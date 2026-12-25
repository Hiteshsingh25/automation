import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { recordUsage } from "@/lib/usage";
import { WhatsAppCloudAdapter } from "@/lib/integrations/whatsapp/adapter";

const replySchema = z.object({
  content: z.string().min(1, "Reply cannot be empty").max(4000),
  isInternalNote: z.boolean().optional().default(false),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string; conversationId: string }> }
) {
  try {
    const { businessId, conversationId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        contact: { select: { phone: true } },
      },
    });
    if (!conversation) throw new NotFoundError("Conversation not found");
    assertResourceBelongsToBusiness(
      conversation.businessId,
      ctx.business.id,
      "Conversation"
    );

    const body = await req.json();
    const { content, isInternalNote } = replySchema.parse(body);

    const isWhatsAppCloud =
      !isInternalNote && conversation.channel === "WHATSAPP_CLOUD";

    let providerMessageId: string | null = null;
    let deliveryStatus: "SENT" | "DELIVERED" | "FAILED" = "DELIVERED";
    let errorCode: string | null = null;
    let errorDetails: string | null = null;

    if (isWhatsAppCloud) {
      const conn = await prisma.whatsAppConnection.findUnique({
        where: { businessId: ctx.business.id },
      });
      const adapter = new WhatsAppCloudAdapter();
      const sendRes = await adapter.sendText({
        businessId: ctx.business.id,
        toPhone: conversation.contact.phone,
        content: content.trim(),
        conversationId: conversation.id,
        phoneNumberId: conn?.phoneNumberId ?? undefined,
      });
      providerMessageId = sendRes.externalMessageId;
      deliveryStatus = sendRes.status;
      errorCode = sendRes.errorCode ?? null;
      errorDetails = sendRes.errorMessage ?? null;
    }

    const message = await prisma.message.create({
      data: {
        businessId: ctx.business.id,
        conversationId: conversation.id,
        direction: "OUTBOUND",
        senderType: isInternalNote ? "SYSTEM_NOTE" : "AGENT",
        senderUserId: ctx.user.id,
        provider: isWhatsAppCloud ? "META_CLOUD_API" : "SIMULATOR",
        providerMessageId,
        content: content.trim(),
        isInternalNote,
        status: deliveryStatus,
        errorCode,
        errorDetails,
      },
      include: {
        senderUser: { select: { id: true, name: true } },
      },
    });

    if (!isInternalNote) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: message.createdAt,
          lastMessagePreview: message.content.slice(0, 140),
          status: conversation.status === "CLOSED" ? "OPEN" : conversation.status,
        },
      });
      await recordUsage({ businessId: ctx.business.id, eventType: "AGENT_REPLY" });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
