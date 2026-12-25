import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";

const updateKnowledgeSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  content: z.string().min(5).max(5000).optional(),
  category: z
    .enum(["FAQ", "PRODUCT", "SERVICE", "PRICING", "BUSINESS_INFO", "POLICY", "SUPPORT"])
    .optional(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  keywords: z.array(z.string().trim().min(1)).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string; itemId: string }> }
) {
  try {
    const { businessId, itemId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });

    const existing = await prisma.knowledgeItem.findUnique({ where: { id: itemId } });
    if (!existing) throw new NotFoundError("Knowledge entry not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Knowledge entry");

    const body = await req.json();
    const input = updateKnowledgeSchema.parse(body);

    const item = await prisma.knowledgeItem.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.content !== undefined ? { content: input.content.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.keywords !== undefined
          ? { keywords: input.keywords.map((k) => k.toLowerCase()) }
          : {}),
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "KNOWLEDGE_UPDATED",
      targetType: "KnowledgeItem",
      targetId: item.id,
    });

    return NextResponse.json({ item });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string; itemId: string }> }
) {
  try {
    const { businessId, itemId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });

    const existing = await prisma.knowledgeItem.findUnique({ where: { id: itemId } });
    if (!existing) throw new NotFoundError("Knowledge entry not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Knowledge entry");

    await prisma.knowledgeItem.delete({ where: { id: existing.id } });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "KNOWLEDGE_DELETED",
      targetType: "KnowledgeItem",
      targetId: existing.id,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
