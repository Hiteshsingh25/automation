import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { getCurrentPeriod } from "@/lib/utils";
import { isUsingMockAI } from "@/lib/env";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const period = getCurrentPeriod();

    const [
      profile,
      botConfig,
      whatsappConnection,
      knowledgeCount,
      publishedWorkflowCount,
      totalConversations,
      pendingHumanCount,
      leadsCount,
      openTicketsCount,
      recentConversations,
      monthlyUsage,
    ] = await Promise.all([
      prisma.businessProfile.findUnique({ where: { businessId: ctx.business.id } }),
      prisma.botConfig.findUnique({ where: { businessId: ctx.business.id } }),
      prisma.whatsAppConnection.findUnique({ where: { businessId: ctx.business.id } }),
      prisma.knowledgeItem.count({
        where: { businessId: ctx.business.id, status: "ACTIVE" },
      }),
      prisma.workflow.count({
        where: { businessId: ctx.business.id, status: "PUBLISHED" },
      }),
      prisma.conversation.count({ where: { businessId: ctx.business.id } }),
      prisma.conversation.count({
        where: {
          businessId: ctx.business.id,
          OR: [{ status: "PENDING_HUMAN" }, { automationPaused: true }],
        },
      }),
      prisma.lead.count({ where: { businessId: ctx.business.id } }),
      prisma.supportTicket.count({
        where: { businessId: ctx.business.id, status: { in: ["OPEN", "IN_PROGRESS"] } },
      }),
      prisma.conversation.findMany({
        where: { businessId: ctx.business.id },
        take: 5,
        orderBy: { lastMessageAt: "desc" },
        include: {
          contact: { select: { id: true, name: true, phone: true } },
          assignedTo: { select: { id: true, name: true } },
        },
      }),
      prisma.usageRecord.groupBy({
        by: ["eventType"],
        where: { businessId: ctx.business.id, period },
        _sum: { count: true },
      }),
    ]);

    const usageMap = Object.fromEntries(
      monthlyUsage.map((u) => [u.eventType, u._sum.count ?? 0])
    );

    const messagesHandled =
      (usageMap.SIMULATOR_MESSAGE ?? 0) +
      (usageMap.BOT_REPLY ?? 0) +
      (usageMap.AGENT_REPLY ?? 0);

    const checklist = [
      {
        id: "profile",
        label: "Complete business profile & hours",
        done: Boolean(profile?.description?.trim() && profile?.category?.trim()),
        href: `/app/${ctx.business.slug}/setup`,
      },
      {
        id: "knowledge",
        label: "Add at least 1 active knowledge entry",
        done: knowledgeCount > 0,
        href: `/app/${ctx.business.slug}/knowledge`,
      },
      {
        id: "workflows",
        label: "Publish at least 1 workflow template",
        done: publishedWorkflowCount > 0,
        href: `/app/${ctx.business.slug}/workflows`,
      },
      {
        id: "bot",
        label: "Publish your AI bot configuration",
        done: botConfig?.publishStatus === "PUBLISHED",
        href: `/app/${ctx.business.slug}/bot-settings`,
      },
      {
        id: "simulator",
        label: "Run a test conversation in Demo Simulator",
        done: totalConversations > 0,
        href: `/demo/${ctx.business.slug}`,
      },
    ];

    return NextResponse.json({
      business: ctx.business,
      effectiveRole: ctx.effectiveRole,
      isSupportMode: ctx.isSupportMode,
      isMockMode: isUsingMockAI(),
      connectionStatus: whatsappConnection?.status ?? "SIMULATOR_ONLY",
      botStatus: botConfig?.publishStatus ?? "DRAFT",
      automationEnabled: botConfig?.automationEnabled ?? true,
      metrics: {
        knowledgeCount,
        publishedWorkflowCount,
        totalConversations,
        pendingHumanCount,
        leadsCount,
        openTicketsCount,
        messagesHandled,
        monthlyMessageLimit: ctx.business.monthlyMessageLimit,
      },
      checklist,
      recentConversations,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
