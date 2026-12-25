import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";

const updateLeadSchema = z.object({
  leadId: z.string().min(1),
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "CLOSED"]),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const leads = await prisma.lead.findMany({
      where: { businessId: ctx.business.id },
      orderBy: { createdAt: "desc" },
      include: { contact: { select: { name: true, phone: true } } },
    });
    return NextResponse.json({ leads });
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
    const ctx = await requireBusinessAccess(businessId);
    const body = await req.json();
    const { leadId, status } = updateLeadSchema.parse(body);

    const existing = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!existing) throw new NotFoundError("Lead not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Lead");

    const lead = await prisma.lead.update({
      where: { id: leadId },
      data: { status },
    });
    return NextResponse.json({ lead });
  } catch (error) {
    return handleApiError(error);
  }
}
