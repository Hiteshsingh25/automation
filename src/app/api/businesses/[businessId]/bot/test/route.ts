import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireBusinessAccess } from "@/lib/auth/tenant";
import { handleApiError } from "@/lib/errors";
import { searchBusinessKnowledge } from "@/lib/knowledge/search";
import { getAIProvider } from "@/lib/ai/provider";

const testSchema = z.object({
  message: z.string().min(1, "Enter a test message").max(1000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const ctx = await requireBusinessAccess(businessId);
    const body = await req.json();
    const { message } = testSchema.parse(body);

    const [profile, botConfig] = await Promise.all([
      prisma.businessProfile.findUnique({ where: { businessId: ctx.business.id } }),
      prisma.botConfig.findUnique({ where: { businessId: ctx.business.id } }),
    ]);

    const config =
      botConfig ??
      (await prisma.botConfig.create({ data: { businessId: ctx.business.id } }));

    const scored = await searchBusinessKnowledge({
      businessId: ctx.business.id,
      query: message,
      limit: 4,
    });
    const matchedKnowledge = scored.map((s) => s.item);

    const ai = getAIProvider();
    const result = await ai.generateReply({
      business: ctx.business,
      profile,
      botConfig: config,
      customerMessage: message,
      history: [],
      matchedKnowledge,
    });

    return NextResponse.json({
      reply: result.reply,
      provider: result.provider,
      isMock: result.isMock,
      usedFallback: result.usedFallback,
      matchedKnowledge: matchedKnowledge.map((k) => ({
        id: k.id,
        title: k.title,
        category: k.category,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
