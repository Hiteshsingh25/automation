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
    const search = req.nextUrl.searchParams.get("search")?.trim() ?? "";

    const contacts = await prisma.contact.findMany({
      where: {
        businessId: ctx.business.id,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: {
          select: { conversations: true, leads: true, supportTickets: true },
        },
      },
    });

    return NextResponse.json({ contacts });
  } catch (error) {
    return handleApiError(error);
  }
}
