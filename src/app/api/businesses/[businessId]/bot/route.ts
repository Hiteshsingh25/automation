import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";
import { isUsingMockAI } from "@/lib/env";

const botConfigSchema = z.object({
  displayName: z.string().min(2).max(80),
  tone: z.enum(["FRIENDLY", "PROFESSIONAL", "CONCISE", "FORMAL", "CUSTOM"]),
  customToneNotes: z.string().max(400).default(""),
  primaryLanguage: z.string().min(2).max(50).default("English"),
  allowedLanguages: z.array(z.string().min(1)).min(1).default(["English"]),
  greetingMessage: z.string().min(2).max(500),
  systemInstructions: z.string().max(2500).default(""),
  fallbackMessage: z.string().min(2).max(600),
  handoffMessage: z.string().min(2).max(600),
  afterHoursBehavior: z.string().max(600).default(""),
  maxResponseLength: z.enum(["SHORT", "MEDIUM", "DETAILED"]).default("MEDIUM"),
  automationEnabled: z.boolean().default(true),
  publishStatus: z.enum(["DRAFT", "PUBLISHED", "PAUSED"]).default("DRAFT"),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const botConfig =
      (await prisma.botConfig.findUnique({ where: { businessId: ctx.business.id } })) ??
      (await prisma.botConfig.create({ data: { businessId: ctx.business.id } }));

    return NextResponse.json({
      botConfig,
      isMockMode: isUsingMockAI(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });
    const body = await req.json();
    const input = botConfigSchema.parse(body);

    const existing = await prisma.botConfig.findUnique({
      where: { businessId: ctx.business.id },
    });

    const nextVersion =
      input.publishStatus === "PUBLISHED" && existing?.publishStatus !== "PUBLISHED"
        ? (existing?.publishedVersion ?? 0) + 1
        : existing?.publishedVersion ?? 1;

    const botConfig = await prisma.botConfig.upsert({
      where: { businessId: ctx.business.id },
      update: {
        ...input,
        publishedVersion: nextVersion,
      },
      create: {
        businessId: ctx.business.id,
        ...input,
        publishedVersion: nextVersion,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action:
        input.publishStatus === "PUBLISHED" ? "BOT_PUBLISHED" : "BOT_CONFIG_UPDATED",
      targetType: "BotConfig",
      targetId: botConfig.id,
      details: {
        publishStatus: botConfig.publishStatus,
        automationEnabled: botConfig.automationEnabled,
        version: botConfig.publishedVersion,
      },
    });

    return NextResponse.json({ botConfig, isMockMode: isUsingMockAI() });
  } catch (error) {
    return handleApiError(error);
  }
}
