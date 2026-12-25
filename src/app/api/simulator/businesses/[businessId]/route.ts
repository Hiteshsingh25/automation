import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError, handleApiError } from "@/lib/errors";
import { isUsingMockAI } from "@/lib/env";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const selectedPhone = req.nextUrl.searchParams.get("phone")?.trim();

    const business = await prisma.business.findFirst({
      where: {
        OR: [{ id: businessId }, { slug: businessId }],
      },
      include: {
        profile: { select: { category: true, description: true } },
        botConfig: {
          select: {
            displayName: true,
            greetingMessage: true,
            publishStatus: true,
            automationEnabled: true,
          },
        },
      },
    });

    if (!business) {
      throw new NotFoundError("Business workspace not found");
    }

    if (business.status !== "ACTIVE") {
      throw new ForbiddenError("This business simulator is currently unavailable");
    }

    const conversations = await prisma.conversation.findMany({
      where: { businessId: business.id, channel: "SIMULATOR" },
      orderBy: { lastMessageAt: "desc" },
      include: {
        contact: { select: { id: true, name: true, phone: true } },
      },
    });

    const activeConv =
      (selectedPhone
        ? conversations.find((c) => c.contact.phone === selectedPhone)
        : conversations[0]) ?? null;

    const messages = activeConv
      ? await prisma.message.findMany({
          where: {
            businessId: business.id,
            conversationId: activeConv.id,
            isInternalNote: false,
          },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            direction: true,
            senderType: true,
            content: true,
            metadata: true,
            createdAt: true,
          },
        })
      : [];

    return NextResponse.json({
      business: {
        id: business.id,
        name: business.name,
        slug: business.slug,
        category: business.profile?.category ?? "Business",
        botDisplayName: business.botConfig?.displayName ?? `${business.name} Assistant`,
        greetingMessage:
          business.botConfig?.greetingMessage ?? "Hello! How can I help you today?",
        publishStatus: business.botConfig?.publishStatus ?? "DRAFT",
        automationEnabled: business.botConfig?.automationEnabled ?? true,
      },
      isMockMode: isUsingMockAI(),
      connectionLabel: "Demo / Simulator",
      conversations: conversations.map((c) => ({
        id: c.id,
        status: c.status,
        automationPaused: c.automationPaused,
        lastMessageAt: c.lastMessageAt,
        lastMessagePreview: c.lastMessagePreview,
        contact: c.contact,
      })),
      activeConversation: activeConv
        ? {
            id: activeConv.id,
            status: activeConv.status,
            automationPaused: activeConv.automationPaused,
            contact: activeConv.contact,
          }
        : null,
      messages,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
