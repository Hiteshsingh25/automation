import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { ConflictError, AppError, handleApiError } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import { recordAuditLog } from "@/lib/audit";

function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (!clean) return "";
  if (clean.length <= 4) return "****";
  return `${"*".repeat(Math.max(0, clean.length - 4))}${clean.slice(-4)}`;
}

const connectionActionSchema = z.object({
  action: z.enum(["CONNECT_TEST", "DISCONNECT"]),
  displayPhone: z.string().max(40).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const env = getEnv();

    const [connection, recentWebhookEvents] = await Promise.all([
      prisma.whatsAppConnection.findUnique({
        where: { businessId: ctx.business.id },
        select: {
          id: true,
          provider: true,
          wabaId: true,
          phoneNumberId: true,
          displayPhone: true,
          status: true,
          isTestConnection: true,
          lastWebhookAt: true,
          lastError: true,
          updatedAt: true,
        },
      }),
      prisma.webhookEvent.findMany({
        where: { businessId: ctx.business.id },
        orderBy: { receivedAt: "desc" },
        take: 10,
        select: {
          id: true,
          providerEventId: true,
          eventType: true,
          status: true,
          errorCode: true,
          errorMessage: true,
          receivedAt: true,
          processedAt: true,
        },
      }),
    ]);

    const publicBase = env.APP_PUBLIC_URL?.trim() || env.APP_URL;

    return NextResponse.json({
      connection,
      envReadiness: {
        graphApiVersion: env.META_GRAPH_API_VERSION,
        hasTestToken: Boolean(env.WHATSAPP_TEST_ACCESS_TOKEN.trim()),
        hasAppSecret: Boolean(env.META_APP_SECRET.trim()),
        hasVerifyToken: Boolean(env.META_WEBHOOK_VERIFY_TOKEN.trim()),
        testPhoneNumberId: env.WHATSAPP_TEST_PHONE_NUMBER_ID || null,
        testWabaId: env.WHATSAPP_TEST_WABA_ID || null,
        maskedTestRecipient: env.WHATSAPP_TEST_RECIPIENT
          ? maskPhone(env.WHATSAPP_TEST_RECIPIENT)
          : null,
        webhookCallbackUrl: `${publicBase.replace(/\/$/, "")}/api/webhooks/whatsapp`,
      },
      recentWebhookEvents,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });
    const env = getEnv();

    const body = await req.json();
    const input = connectionActionSchema.parse(body);

    if (input.action === "DISCONNECT") {
      const updated = await prisma.whatsAppConnection.upsert({
        where: { businessId: ctx.business.id },
        update: {
          status: "DISCONNECTED",
          phoneNumberId: null,
        },
        create: {
          businessId: ctx.business.id,
          status: "DISCONNECTED",
        },
      });

      await recordAuditLog({
        actorUserId: ctx.user.id,
        businessId: ctx.business.id,
        action: "WHATSAPP_TEST_DISCONNECTED",
        targetType: "WhatsAppConnection",
        targetId: updated.id,
      });

      return NextResponse.json({ connection: updated });
    }

    const phoneNumberId = env.WHATSAPP_TEST_PHONE_NUMBER_ID.trim();
    const wabaId = env.WHATSAPP_TEST_WABA_ID.trim();
    if (!phoneNumberId || !env.WHATSAPP_TEST_ACCESS_TOKEN.trim()) {
      throw new AppError(
        "WHATSAPP_TEST_PHONE_NUMBER_ID and WHATSAPP_TEST_ACCESS_TOKEN must be configured in server .env first.",
        400,
        "MISSING_TEST_ENV"
      );
    }

    const ownerConflict = await prisma.whatsAppConnection.findFirst({
      where: {
        phoneNumberId,
        businessId: { not: ctx.business.id },
      },
      select: { businessId: true },
    });

    if (ownerConflict) {
      throw new ConflictError(
        "This Meta test Phone Number ID is already bound to another business workspace. Disconnect it there first."
      );
    }

    const connection = await prisma.whatsAppConnection.upsert({
      where: { businessId: ctx.business.id },
      update: {
        provider: "META_CLOUD_API",
        phoneNumberId,
        wabaId: wabaId || null,
        displayPhone: input.displayPhone?.trim() || "Meta Test Number",
        status: "TESTING",
        tokenRef: "ENV:WHATSAPP_TEST_ACCESS_TOKEN",
        isTestConnection: true,
        lastError: null,
      },
      create: {
        businessId: ctx.business.id,
        provider: "META_CLOUD_API",
        phoneNumberId,
        wabaId: wabaId || null,
        displayPhone: input.displayPhone?.trim() || "Meta Test Number",
        status: "TESTING",
        tokenRef: "ENV:WHATSAPP_TEST_ACCESS_TOKEN",
        isTestConnection: true,
      },
      select: {
        id: true,
        provider: true,
        wabaId: true,
        phoneNumberId: true,
        displayPhone: true,
        status: true,
        isTestConnection: true,
        lastWebhookAt: true,
        lastError: true,
        updatedAt: true,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "WHATSAPP_TEST_CONNECTED",
      targetType: "WhatsAppConnection",
      targetId: connection.id,
      details: { phoneNumberId },
    });

    return NextResponse.json({ connection });
  } catch (error) {
    return handleApiError(error);
  }
}
