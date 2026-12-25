import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";

const updateConvSchema = z.object({
  status: z.enum(["OPEN", "PENDING_HUMAN", "CLOSED"]).optional(),
  assignedToUserId: z.string().nullable().optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
  contactTags: z.array(z.string().trim().min(1)).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string; conversationId: string }> }
) {
  try {
    const { businessId, conversationId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        contact: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            senderUser: { select: { id: true, name: true } },
          },
        },
        workflowRuns: {
          orderBy: { startedAt: "desc" },
          take: 5,
          include: { workflow: { select: { name: true, templateType: true } } },
        },
        leads: { orderBy: { createdAt: "desc" } },
        supportTickets: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!conversation) throw new NotFoundError("Conversation not found");
    assertResourceBelongsToBusiness(
      conversation.businessId,
      ctx.business.id,
      "Conversation"
    );

    const members = await prisma.businessMember.findMany({
      where: { businessId: ctx.business.id, status: "ACTIVE" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({
      conversation,
      agents: members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        role: m.role,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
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

    const body = await req.json();
    const input = updateConvSchema.parse(body);

    if (input.assignedToUserId) {
      const targetMember = await prisma.businessMember.findUnique({
        where: {
          userId_businessId: {
            userId: input.assignedToUserId,
            businessId: ctx.business.id,
          },
        },
      });
      if (!targetMember || targetMember.status !== "ACTIVE") {
        throw new NotFoundError("Assigned agent does not belong to this business");
      }
    }

    if (input.contactTags !== undefined) {
      await prisma.contact.update({
        where: { id: existing.contactId },
        data: { tags: input.contactTags },
      });
    }

    const updated = await prisma.conversation.update({
      where: { id: existing.id },
      data: {
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.assignedToUserId !== undefined
          ? { assignedToUserId: input.assignedToUserId }
          : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
      },
      include: {
        contact: true,
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "CONVERSATION_UPDATED",
      targetType: "Conversation",
      targetId: updated.id,
      details: {
        status: updated.status,
        assignedToUserId: updated.assignedToUserId,
      },
    });

    return NextResponse.json({ conversation: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
