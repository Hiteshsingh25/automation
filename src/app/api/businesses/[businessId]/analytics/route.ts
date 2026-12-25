import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { getCurrentPeriod } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const period = getCurrentPeriod();

    const [
      conversationsByStatus,
      messagesBySender,
      usageByEvent,
      workflowRunsByStatus,
      leadsCount,
      ticketsByStatus,
      topWorkflows,
    ] = await Promise.all([
      prisma.conversation.groupBy({
        by: ["status"],
        where: { businessId: ctx.business.id },
        _count: { _all: true },
      }),
      prisma.message.groupBy({
        by: ["senderType"],
        where: { businessId: ctx.business.id, isInternalNote: false },
        _count: { _all: true },
      }),
      prisma.usageRecord.groupBy({
        by: ["eventType"],
        where: { businessId: ctx.business.id, period },
        _sum: { count: true },
      }),
      prisma.workflowRun.groupBy({
        by: ["status"],
        where: { businessId: ctx.business.id },
        _count: { _all: true },
      }),
      prisma.lead.count({ where: { businessId: ctx.business.id } }),
      prisma.supportTicket.groupBy({
        by: ["status"],
        where: { businessId: ctx.business.id },
        _count: { _all: true },
      }),
      prisma.workflow.findMany({
        where: { businessId: ctx.business.id },
        select: {
          id: true,
          name: true,
          templateType: true,
          status: true,
          _count: { select: { runs: true } },
        },
        orderBy: { runs: { _count: "desc" } },
        take: 6,
      }),
    ]);

    return NextResponse.json({
      period,
      monthlyMessageLimit: ctx.business.monthlyMessageLimit,
      conversationsByStatus: conversationsByStatus.map((c) => ({
        status: c.status,
        count: c._count._all,
      })),
      messagesBySender: messagesBySender.map((m) => ({
        senderType: m.senderType,
        count: m._count._all,
      })),
      usageByEvent: usageByEvent.map((u) => ({
        eventType: u.eventType,
        count: u._sum.count ?? 0,
      })),
      workflowRunsByStatus: workflowRunsByStatus.map((w) => ({
        status: w.status,
        count: w._count._all,
      })),
      leadsCount,
      ticketsByStatus: ticketsByStatus.map((t) => ({
        status: t.status,
        count: t._count._all,
      })),
      topWorkflows,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
