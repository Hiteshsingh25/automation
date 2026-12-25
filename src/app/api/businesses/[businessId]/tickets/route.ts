import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertResourceBelongsToBusiness,
  requireBusinessAccess,
} from "@/lib/auth/tenant";
import { NotFoundError, handleApiError } from "@/lib/errors";

const updateTicketSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const tickets = await prisma.supportTicket.findMany({
      where: { businessId: ctx.business.id },
      orderBy: { createdAt: "desc" },
      include: { contact: { select: { name: true, phone: true } } },
    });
    return NextResponse.json({ tickets });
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
    const { ticketId, status, priority } = updateTicketSchema.parse(body);

    const existing = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!existing) throw new NotFoundError("Support ticket not found");
    assertResourceBelongsToBusiness(existing.businessId, ctx.business.id, "Support ticket");

    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
      },
    });
    return NextResponse.json({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}
