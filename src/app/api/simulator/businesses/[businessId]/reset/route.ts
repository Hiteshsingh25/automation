import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { NotFoundError, handleApiError } from "@/lib/errors";

const resetSchema = z.object({
  contactPhone: z.string().min(3).max(40),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const business = await prisma.business.findFirst({
      where: {
        OR: [{ id: businessId }, { slug: businessId }],
      },
      include: { botConfig: { select: { greetingMessage: true } } },
    });

    if (!business) {
      throw new NotFoundError("Business workspace not found");
    }

    const body = await req.json();
    const { contactPhone } = resetSchema.parse(body);

    const contact = await prisma.contact.findUnique({
      where: {
        businessId_phone: {
          businessId: business.id,
          phone: contactPhone.trim(),
        },
      },
    });

    if (!contact) {
      return NextResponse.json({ ok: true, reset: false });
    }

    const conv = await prisma.conversation.findFirst({
      where: {
        businessId: business.id,
        contactId: contact.id,
        channel: "SIMULATOR",
      },
    });

    if (conv) {
      await prisma.$transaction([
        prisma.workflowRun.deleteMany({
          where: { businessId: business.id, conversationId: conv.id },
        }),
        prisma.message.deleteMany({
          where: { businessId: business.id, conversationId: conv.id },
        }),
        prisma.conversation.update({
          where: { id: conv.id },
          data: {
            automationPaused: false,
            status: "OPEN",
            lastMessagePreview: business.botConfig?.greetingMessage?.slice(0, 120) ?? "",
            lastMessageAt: new Date(),
          },
        }),
        prisma.message.create({
          data: {
            businessId: business.id,
            conversationId: conv.id,
            direction: "OUTBOUND",
            senderType: "BOT",
            content:
              business.botConfig?.greetingMessage ??
              "Hello! How can I help you today?",
            metadata: { provider: "reset-greeting", isMock: true },
          },
        }),
      ]);
    }

    return NextResponse.json({ ok: true, reset: true });
  } catch (error) {
    return handleApiError(error);
  }
}
