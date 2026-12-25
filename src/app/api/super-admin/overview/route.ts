import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { getCurrentPeriod } from "@/lib/utils";
import { isUsingMockAI } from "@/lib/env";

export async function GET() {
  try {
    await requireSuperAdmin();
    const period = getCurrentPeriod();

    const [
      totalBusinesses,
      activeBusinesses,
      suspendedBusinesses,
      archivedBusinesses,
      totalConversations,
      totalMessages,
      totalLeads,
      totalTickets,
      recentBusinesses,
      recentAuditLogs,
      periodUsage,
    ] = await Promise.all([
      prisma.business.count(),
      prisma.business.count({ where: { status: "ACTIVE" } }),
      prisma.business.count({ where: { status: "SUSPENDED" } }),
      prisma.business.count({ where: { status: "ARCHIVED" } }),
      prisma.conversation.count(),
      prisma.message.count({ where: { isInternalNote: false } }),
      prisma.lead.count(),
      prisma.supportTicket.count(),
      prisma.business.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          profile: { select: { category: true } },
          botConfig: { select: { publishStatus: true, automationEnabled: true } },
          _count: {
            select: { conversations: true, messages: true, knowledgeItems: true },
          },
        },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { name: true, email: true } },
          business: { select: { name: true, slug: true } },
        },
      }),
      prisma.usageRecord.groupBy({
        by: ["eventType"],
        where: { period },
        _sum: { count: true },
      }),
    ]);

    return NextResponse.json({
      metrics: {
        totalBusinesses,
        activeBusinesses,
        suspendedBusinesses,
        archivedBusinesses,
        totalConversations,
        totalMessages,
        totalLeads,
        totalTickets,
      },
      isMockMode: isUsingMockAI(),
      period,
      periodUsage: periodUsage.map((u) => ({
        eventType: u.eventType,
        count: u._sum.count ?? 0,
      })),
      recentBusinesses,
      recentAuditLogs,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
