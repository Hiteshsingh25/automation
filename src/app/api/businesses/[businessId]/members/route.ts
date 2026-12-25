import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { ConflictError, NotFoundError, handleApiError } from "@/lib/errors";
import { hashPassword } from "@/lib/auth/password";
import { recordAuditLog } from "@/lib/audit";

const addMemberSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8),
  role: z.enum(["OWNER", "AGENT"]).default("AGENT"),
});

const toggleMemberSchema = z.object({
  memberId: z.string().min(1),
  status: z.enum(["ACTIVE", "DISABLED"]),
  role: z.enum(["OWNER", "AGENT"]).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const members = await prisma.businessMember.findMany({
      where: { businessId: ctx.business.id },
      orderBy: { createdAt: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
      },
    });
    return NextResponse.json({ members });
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
    const input = addMemberSchema.parse(body);

    const passwordHash = await hashPassword(input.password);
    let user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          name: input.name.trim(),
          email: input.email,
          passwordHash,
          globalRole: "USER",
        },
      });
    }

    const existingMembership = await prisma.businessMember.findUnique({
      where: { userId_businessId: { userId: user.id, businessId: ctx.business.id } },
    });
    if (existingMembership) {
      throw new ConflictError("This user is already a member of this business workspace");
    }

    const member = await prisma.businessMember.create({
      data: {
        userId: user.id,
        businessId: ctx.business.id,
        role: input.role,
        status: "ACTIVE",
      },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "MEMBER_ADDED",
      targetType: "BusinessMember",
      targetId: member.id,
      details: { role: input.role, email: input.email },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId, { requiredRoles: ["OWNER"] });
    const body = await req.json();
    const input = toggleMemberSchema.parse(body);

    const existing = await prisma.businessMember.findFirst({
      where: { id: input.memberId, businessId: ctx.business.id },
    });
    if (!existing) throw new NotFoundError("Member not found in this business");

    const member = await prisma.businessMember.update({
      where: { id: existing.id },
      data: {
        status: input.status,
        ...(input.role ? { role: input.role } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "MEMBER_UPDATED",
      targetType: "BusinessMember",
      targetId: member.id,
      details: { status: member.status, role: member.role },
    });

    return NextResponse.json({ member });
  } catch (error) {
    return handleApiError(error);
  }
}
