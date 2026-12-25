import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { workflowStepsSchema } from "@/lib/workflows/types";
import { recordAuditLog } from "@/lib/audit";

const updateWorkflowSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(600).optional(),
  triggerIntents: z.array(z.string().trim().min(1)).optional(),
  triggerKeywords: z.array(z.string().trim().min(1)).optional(),
  steps: workflowStepsSchema.optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "PAUSED"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string; workflowId: string }> }
) {
  try {
    const { businessId, workflowId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });

    const existing = await prisma.workflow.findUnique({ where: { id: workflowId } });
    if (!existing) throw new NotFoundError("Workflow not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Workflow");

    const body = await req.json();
    const input = updateWorkflowSchema.parse(body);

    const nextVersion =
      input.status === "PUBLISHED" && existing.status !== "PUBLISHED"
        ? existing.version + 1
        : existing.version;

    const workflow = await prisma.workflow.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.triggerIntents !== undefined ? { triggerIntents: input.triggerIntents } : {}),
        ...(input.triggerKeywords !== undefined
          ? { triggerKeywords: input.triggerKeywords.map((k) => k.toLowerCase()) }
          : {}),
        ...(input.steps !== undefined ? { steps: input.steps } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        version: nextVersion,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: input.status === "PUBLISHED" ? "WORKFLOW_PUBLISHED" : "WORKFLOW_UPDATED",
      targetType: "Workflow",
      targetId: workflow.id,
    });

    return NextResponse.json({ workflow });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string; workflowId: string }> }
) {
  try {
    const { businessId, workflowId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });

    const existing = await prisma.workflow.findUnique({ where: { id: workflowId } });
    if (!existing) throw new NotFoundError("Workflow not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Workflow");

    await prisma.workflow.delete({ where: { id: existing.id } });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "WORKFLOW_DELETED",
      targetType: "Workflow",
      targetId: existing.id,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
