import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { NotFoundError, RateLimitError, handleApiError } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { processInboundMessage } from "@/lib/bot/orchestrator";

const simulatorMessageSchema = z.object({
  contactPhone: z.string().min(3).max(40).default("+1-555-9901"),
  contactName: z.string().min(1).max(80).optional(),
  content: z.string().min(1, "Message cannot be empty").max(2000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`sim:${ip}`, 40, 60_000);
    if (!limit.allowed) {
      throw new RateLimitError("Simulator rate limit exceeded. Please wait a few seconds.");
    }

    const { businessId } = await context.params;
    const business = await prisma.business.findFirst({
      where: {
        OR: [{ id: businessId }, { slug: businessId }],
      },
      select: { id: true },
    });

    if (!business) {
      throw new NotFoundError("Business workspace not found");
    }

    const body = await req.json();
    const input = simulatorMessageSchema.parse(body);

    const result = await processInboundMessage({
      businessId: business.id,
      contactPhone: input.contactPhone,
      contactName: input.contactName,
      content: input.content,
      channel: "SIMULATOR",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
