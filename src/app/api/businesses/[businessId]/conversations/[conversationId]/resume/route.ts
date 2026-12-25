import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string; conversationId: string }> }
) {
  try {
    const { businessId, conversationId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const existing = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!existing) throw new NotFoundError("Conversation not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Conversation");

    const updated = await prisma.conversation.update({
      where: { id: existing.id },
      data: {
        automationPaused: false,
        status: existing.status === "PENDING_HUMAN" ? "OPEN" : existing.status,
      },
    });

    await prisma.message.create({
      data: {
        businessId: ctx.business.id,
        conversationId: existing.id,
        direction: "OUTBOUND",
        senderType: "SYSTEM_NOTE",
        senderUserId: ctx.user.id,
        isInternalNote: true,
        content: `${ctx.user.name} resumed bot automation for this conversation.`,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "BOT_AUTOMATION_RESUMED",
      targetType: "Conversation",
      targetId: existing.id,
    });

    return NextResponse.json({ conversation: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
