import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { AppError, ForbiddenError, handleApiError } from "@/lib/errors";
import { getEnv } from "@/lib/env";
import {
  sendWhatsAppTemplate,
  sendWhatsAppText,
} from "@/lib/integrations/whatsapp/send-text";
import { recordAuditLog } from "@/lib/audit";

const testSendSchema = z.object({
  mode: z.enum(["template", "text"]).default("template"),
  templateName: z.string().min(1).max(80).default("hello_world"),
  languageCode: z.string().min(2).max(20).default("en_US"),
  text: z.string().max(1000).optional(),
  recipientPhone: z.string().max(40).optional(),
});

function digitsOnly(v: string): string {
  return v.replace(/[^\d]/g, "");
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
    const input = testSendSchema.parse(body);

    const conn = await prisma.whatsAppConnection.findUnique({
      where: { businessId: ctx.business.id },
    });

    const phoneNumberId =
      conn?.phoneNumberId || env.WHATSAPP_TEST_PHONE_NUMBER_ID.trim();
    if (!phoneNumberId || !env.WHATSAPP_TEST_ACCESS_TOKEN.trim()) {
      throw new AppError(
        "Test WhatsApp credentials (WHATSAPP_TEST_ACCESS_TOKEN / WHATSAPP_TEST_PHONE_NUMBER_ID) are not configured.",
        400,
        "MISSING_TEST_ENV"
      );
    }

    const allowedTestRecipient = env.WHATSAPP_TEST_RECIPIENT.trim();
    const targetRecipient = input.recipientPhone?.trim() || allowedTestRecipient;

    if (!targetRecipient) {
      throw new AppError(
        "No recipient number provided and WHATSAPP_TEST_RECIPIENT is not set.",
        400,
        "MISSING_RECIPIENT"
      );
    }

    if (
      allowedTestRecipient &&
      digitsOnly(targetRecipient) !== digitsOnly(allowedTestRecipient)
    ) {
      throw new ForbiddenError(
        "Phase 2 test sends are restricted to the configured WHATSAPP_TEST_RECIPIENT."
      );
    }

    const result =
      input.mode === "template"
        ? await sendWhatsAppTemplate({
            phoneNumberId,
            toPhone: targetRecipient,
            templateName: input.templateName,
            languageCode: input.languageCode,
          })
        : await sendWhatsAppText({
            phoneNumberId,
            toPhone: targetRecipient,
            body:
              input.text?.trim() ||
              `Test message from ${ctx.business.name} via WhatsApp Cloud API.`,
          });

    if (conn) {
      await prisma.whatsAppConnection.update({
        where: { id: conn.id },
        data: {
          lastError: result.ok
            ? null
            : `${result.errorCode ?? "ERROR"}: ${result.errorMessage ?? "Test send failed"}`.slice(
                0,
                240
              ),
        },
      });
    }

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "WHATSAPP_TEST_SEND",
      targetType: "WhatsAppConnection",
      targetId: conn?.id ?? phoneNumberId,
      details: {
        mode: input.mode,
        ok: result.ok,
        providerMessageId: result.providerMessageId,
        errorCode: result.errorCode,
      },
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.errorMessage || "Meta Graph API rejected test send",
          errorCode: result.errorCode,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      providerMessageId: result.providerMessageId,
      status: result.status,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
