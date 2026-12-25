import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const filter = req.nextUrl.searchParams.get("filter") ?? "ALL";
    const search = req.nextUrl.searchParams.get("search")?.trim() ?? "";

    const whereFilter: Record<string, unknown> = {
      businessId: ctx.business.id,
    };

    if (filter === "OPEN") {
      whereFilter.status = { in: ["OPEN", "PENDING_HUMAN"] };
    } else if (filter === "UNASSIGNED") {
      whereFilter.assignedToUserId = null;
      whereFilter.status = { not: "CLOSED" };
    } else if (filter === "ASSIGNED_ME") {
      whereFilter.assignedToUserId = ctx.user.id;
    } else if (filter === "BOT_ACTIVE") {
      whereFilter.automationPaused = false;
      whereFilter.status = { not: "CLOSED" };
    } else if (filter === "HUMAN_TAKEOVER") {
      whereFilter.automationPaused = true;
    } else if (filter === "CLOSED") {
      whereFilter.status = "CLOSED";
    }

    if (search) {
      whereFilter.contact = {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { phone: { contains: search, mode: "insensitive" } },
        ],
      };
    }

    const [conversations, members] = await Promise.all([
      prisma.conversation.findMany({
        where: whereFilter,
        orderBy: { lastMessageAt: "desc" },
        include: {
          contact: true,
          assignedTo: { select: { id: true, name: true, email: true } },
          _count: { select: { messages: true } },
        },
      }),
      prisma.businessMember.findMany({
        where: { businessId: ctx.business.id, status: "ACTIVE" },
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    return NextResponse.json({
      conversations,
      agents: members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
