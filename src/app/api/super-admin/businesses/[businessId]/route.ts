import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";
import { hashPassword } from "@/lib/auth/password";
import { recordAuditLog } from "@/lib/audit";

const updateBusinessSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "ARCHIVED"]).optional(),
  planTier: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]).optional(),
  monthlyMessageLimit: z.coerce.number().int().min(100).max(1000000).optional(),
  resetOwnerPassword: z
    .object({
      userId: z.string().min(1),
      newPassword: z.string().min(8),
    })
    .optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { businessId } = await context.params;

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      include: {
        profile: true,
        botConfig: true,
        whatsappConnection: true,
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, isActive: true } },
          },
        },
        _count: {
          select: {
            conversations: true,
            messages: true,
            knowledgeItems: true,
            workflows: true,
            leads: true,
            supportTickets: true,
          },
        },
      },
    });

    if (!business) {
      throw new NotFoundError("Business workspace not found");
    }

    const recentLogs = await prisma.auditLog.findMany({
      where: { businessId: business.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { actor: { select: { name: true, email: true } } },
    });

    await recordAuditLog({
      actorUserId: admin.id,
      businessId: business.id,
      action: "SUPER_ADMIN_VIEW_BUSINESS",
      targetType: "Business",
      targetId: business.id,
    });

    return NextResponse.json({ business, recentLogs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { businessId } = await context.params;
    const body = await req.json();
    const input = updateBusinessSchema.parse(body);

    const existing = await prisma.business.findUnique({ where: { id: businessId } });
    if (!existing) {
      throw new NotFoundError("Business workspace not found");
    }

    if (input.resetOwnerPassword) {
      const membership = await prisma.businessMember.findUnique({
        where: {
          userId_businessId: {
            userId: input.resetOwnerPassword.userId,
            businessId,
          },
        },
      });
      if (!membership) {
        throw new NotFoundError("Member does not belong to this business");
      }
      const passwordHash = await hashPassword(input.resetOwnerPassword.newPassword);
      await prisma.user.update({
        where: { id: input.resetOwnerPassword.userId },
        data: { passwordHash },
      });
      await recordAuditLog({
        actorUserId: admin.id,
        businessId,
        action: "OWNER_PASSWORD_RESET",
        targetType: "User",
        targetId: input.resetOwnerPassword.userId,
      });
    }

    const updated = await prisma.business.update({
      where: { id: businessId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.planTier !== undefined ? { planTier: input.planTier } : {}),
        ...(input.monthlyMessageLimit !== undefined
          ? { monthlyMessageLimit: input.monthlyMessageLimit }
          : {}),
      },
    });

    await recordAuditLog({
      actorUserId: admin.id,
      businessId,
      action: "BUSINESS_UPDATED",
      targetType: "Business",
      targetId: businessId,
      details: {
        status: updated.status,
        planTier: updated.planTier,
        monthlyMessageLimit: updated.monthlyMessageLimit,
      },
    });

    return NextResponse.json({ business: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
