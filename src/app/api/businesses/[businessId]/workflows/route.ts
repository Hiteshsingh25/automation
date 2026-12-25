import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { WORKFLOW_TEMPLATES } from "@/lib/workflows/templates";
import { workflowStepsSchema } from "@/lib/workflows/types";
import { recordAuditLog } from "@/lib/audit";

const createWorkflowSchema = z.object({
  templateType: z
    .enum([
      "GENERAL_ENQUIRY",
      "LEAD_CAPTURE",
      "APPOINTMENT_REQUEST",
      "PRODUCT_ENQUIRY",
      "SUPPORT_TICKET",
      "HUMAN_HANDOFF",
      "CUSTOM",
    ])
    .optional(),
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(600).optional(),
  triggerIntents: z.array(z.string().trim().min(1)).optional(),
  triggerKeywords: z.array(z.string().trim().min(1)).optional(),
  steps: workflowStepsSchema.optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "PAUSED"]).default("DRAFT"),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const [workflows, recentRuns] = await Promise.all([
      prisma.workflow.findMany({
        where: { businessId: ctx.business.id },
        orderBy: { updatedAt: "desc" },
        include: {
          _count: { select: { runs: true } },
        },
      }),
      prisma.workflowRun.findMany({
        where: { businessId: ctx.business.id },
        take: 15,
        orderBy: { startedAt: "desc" },
        include: {
          workflow: { select: { name: true, templateType: true } },
          conversation: {
            select: {
              id: true,
              contact: { select: { name: true, phone: true } },
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      workflows,
      recentRuns,
      templates: WORKFLOW_TEMPLATES,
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
    const body = await req.json();
    const input = createWorkflowSchema.parse(body);

    const tpl = input.templateType
      ? WORKFLOW_TEMPLATES.find((t) => t.templateType === input.templateType)
      : undefined;

    const workflow = await prisma.workflow.create({
      data: {
        businessId: ctx.business.id,
        name: input.name?.trim() || tpl?.name || "Custom Workflow",
        description: input.description ?? tpl?.description ?? "",
        templateType: input.templateType ?? "CUSTOM",
        triggerIntents: input.triggerIntents ?? tpl?.triggerIntents ?? [],
        triggerKeywords: (input.triggerKeywords ?? tpl?.triggerKeywords ?? []).map((k) =>
          k.toLowerCase()
        ),
        steps: input.steps ?? tpl?.steps ?? [
          { id: "step-1", type: "TRIGGER", label: "Trigger" },
          { id: "step-2", type: "SEND_MESSAGE", label: "Reply", message: "How can I assist you?" },
          { id: "step-3", type: "END_WORKFLOW", label: "End" },
        ],
        status: input.status,
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "WORKFLOW_CREATED",
      targetType: "Workflow",
      targetId: workflow.id,
    });

    return NextResponse.json({ workflow }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
