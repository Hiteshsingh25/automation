import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { recordAuditLog } from "@/lib/audit";

const createKnowledgeSchema = z.object({
  title: z.string().min(2, "Title is required").max(160),
  content: z.string().min(5, "Content must be at least 5 characters").max(5000),
  category: z
    .enum(["FAQ", "PRODUCT", "SERVICE", "PRICING", "BUSINESS_INFO", "POLICY", "SUPPORT"])
    .default("FAQ"),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).default("ACTIVE"),
  keywords: z.array(z.string().trim().min(1)).default([]),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);

    const search = req.nextUrl.searchParams.get("search")?.trim() ?? "";
    const category = req.nextUrl.searchParams.get("category")?.trim() ?? "";
    const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";

    const items = await prisma.knowledgeItem.findMany({
      where: {
        businessId: ctx.business.id,
        ...(category ? { category: category as never } : {}),
        ...(status ? { status: status as never } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { content: { contains: search, mode: "insensitive" } },
                { keywords: { has: search.toLowerCase() } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ items });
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
    const input = createKnowledgeSchema.parse(body);

    const item = await prisma.knowledgeItem.create({
      data: {
        businessId: ctx.business.id,
        title: input.title.trim(),
        content: input.content.trim(),
        category: input.category,
        status: input.status,
        keywords: input.keywords.map((k) => k.toLowerCase()),
      },
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      businessId: ctx.business.id,
      action: "KNOWLEDGE_CREATED",
      targetType: "KnowledgeItem",
      targetId: item.id,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
