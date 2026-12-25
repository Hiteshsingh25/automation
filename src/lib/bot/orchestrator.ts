import type { ChannelType, Message, MessageProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { recordUsage } from "@/lib/usage";
import { searchBusinessKnowledge } from "@/lib/knowledge/search";
import { getAIProvider, type ConversationTurn } from "@/lib/ai/provider";
import { runOrContinueWorkflow } from "@/lib/workflows/engine";
import { isUsingMockAI } from "@/lib/env";
import type { MessagingTransportAdapter } from "@/lib/integrations/whatsapp/adapter";

export interface ProcessInboundResult {
  conversationId: string;
  inboundMessage: Message;
  outboundMessage: Message | null;
  pausedReason: "HUMAN_TAKEOVER" | "BOT_DISABLED" | "OPT_OUT" | null;
  isMockMode: boolean;
}

const OPT_OUT_PATTERN = /^(stop|unsubscribe|opt\s*out|cancel\s*messages)$/i;

export async function processInboundMessage(params: {
  businessId: string;
  contactPhone: string;
  contactName?: string;
  content: string;
  channel?: ChannelType;
  provider?: MessageProvider;
  providerMessageId?: string;
  phoneNumberId?: string;
  transport?: MessagingTransportAdapter;
}): Promise<ProcessInboundResult> {
  const {
    businessId,
    contactPhone,
    contactName,
    content,
    channel = "SIMULATOR",
    provider = channel === "WHATSAPP_CLOUD" ? "META_CLOUD_API" : "SIMULATOR",
    providerMessageId,
    phoneNumberId,
    transport,
  } = params;

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: {
      profile: true,
      botConfig: true,
    },
  });

  if (!business) {
    throw new NotFoundError("Business workspace not found");
  }

  if (business.status !== "ACTIVE") {
    throw new ForbiddenError("This business workspace is currently suspended or archived");
  }

  const botConfig =
    business.botConfig ??
    (await prisma.botConfig.create({
      data: { businessId: business.id },
    }));

  const normalizedPhone = contactPhone.trim();
  const displayName = contactName?.trim() || `Guest ${normalizedPhone.slice(-4)}`;

  const contact = await prisma.contact.upsert({
    where: {
      businessId_phone: {
        businessId: business.id,
        phone: normalizedPhone,
      },
    },
    update: contactName?.trim() ? { name: contactName.trim() } : {},
    create: {
      businessId: business.id,
      phone: normalizedPhone,
      name: displayName,
    },
  });

  let conversation = await prisma.conversation.findFirst({
    where: {
      businessId: business.id,
      contactId: contact.id,
      channel,
    },
    orderBy: { updatedAt: "desc" },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        businessId: business.id,
        contactId: contact.id,
        channel,
        status: "OPEN",
        automationPaused: false,
      },
    });
  } else if (conversation.status === "CLOSED") {
    conversation = await prisma.conversation.update({
      where: { id: conversation.id },
      data: { status: "OPEN" },
    });
  }

  const inboundMessage = await prisma.message.create({
    data: {
      businessId: business.id,
      conversationId: conversation.id,
      direction: "INBOUND",
      senderType: "CUSTOMER",
      provider,
      providerMessageId: providerMessageId ?? null,
      content: content.trim(),
      status: provider === "META_CLOUD_API" ? "RECEIVED" : "DELIVERED",
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: inboundMessage.createdAt,
      lastMessagePreview: inboundMessage.content.slice(0, 140),
    },
  });

  await recordUsage({
    businessId: business.id,
    eventType:
      channel === "WHATSAPP_CLOUD" ? "WHATSAPP_MESSAGE" : "SIMULATOR_MESSAGE",
  });

  // 1. Check human takeover
  if (conversation.automationPaused) {
    return {
      conversationId: conversation.id,
      inboundMessage,
      outboundMessage: null,
      pausedReason: "HUMAN_TAKEOVER",
      isMockMode: isUsingMockAI(),
    };
  }

  // 2. Check bot enabled & published status
  if (!botConfig.automationEnabled || botConfig.publishStatus !== "PUBLISHED") {
    return {
      conversationId: conversation.id,
      inboundMessage,
      outboundMessage: null,
      pausedReason: "BOT_DISABLED",
      isMockMode: isUsingMockAI(),
    };
  }

  // 3. Opt-out rule
  if (OPT_OUT_PATTERN.test(content.trim())) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { automationPaused: true },
    });
    const outboundMessage = await prisma.message.create({
      data: {
        businessId: business.id,
        conversationId: conversation.id,
        direction: "OUTBOUND",
        senderType: "BOT",
        content: "You have been opted out of automated replies for this conversation. A human agent can still assist if needed.",
        status: "DELIVERED",
        metadata: { provider: "rule-engine", isMock: isUsingMockAI(), optOut: true },
      },
    });
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: outboundMessage.createdAt,
        lastMessagePreview: outboundMessage.content.slice(0, 140),
      },
    });
    return {
      conversationId: conversation.id,
      inboundMessage,
      outboundMessage,
      pausedReason: "OPT_OUT",
      isMockMode: isUsingMockAI(),
    };
  }

  // Load recent conversation history for context
  const recentMessages = await prisma.message.findMany({
    where: {
      businessId: business.id,
      conversationId: conversation.id,
      isInternalNote: false,
      id: { not: inboundMessage.id },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const history: ConversationTurn[] = recentMessages.reverse().map((m) => ({
    role: m.direction === "INBOUND" ? "user" : "assistant",
    content: m.content,
  }));

  // 4. Hybrid Workflow Engine check
  const wfResult = await runOrContinueWorkflow({
    business,
    profile: business.profile,
    botConfig,
    contact,
    conversation,
    customerMessage: content.trim(),
    history,
  });

  let replyText: string;
  let replyMetadata: Record<string, unknown>;

  if (wfResult.handled && wfResult.reply) {
    replyText = wfResult.reply;
    replyMetadata = {
      provider: wfResult.provider ?? "workflow-engine",
      isMock: wfResult.isMock ?? isUsingMockAI(),
      workflowRunId: wfResult.workflowRunId,
      workflowName: wfResult.workflowName,
      handoffTriggered: wfResult.handoffTriggered ?? false,
      matchedKnowledgeIds: wfResult.matchedKnowledgeIds ?? [],
    };
  } else {
    // 5. Business-scoped knowledge retrieval + AI response
    const scoredKnowledge = await searchBusinessKnowledge({
      businessId: business.id,
      query: content.trim(),
      limit: 4,
    });
    const matchedKnowledge = scoredKnowledge.map((s) => s.item);

    const ai = getAIProvider();
    let aiResult;
    try {
      aiResult = await ai.generateReply({
        business,
        profile: business.profile,
        botConfig,
        customerMessage: content.trim(),
        history,
        matchedKnowledge,
      });
    } catch (err) {
      console.error("[AI_PROVIDER_ERROR]", err instanceof Error ? err.message : "AI call failed");
      aiResult = {
        reply: botConfig.fallbackMessage,
        provider: "mock-demo" as const,
        isMock: true,
        model: "fallback",
        usedFallback: true,
      };
    }

    if (!aiResult.isMock) {
      await recordUsage({
        businessId: business.id,
        eventType: "AI_COMPLETION",
      });
    }

    replyText = aiResult.reply;
    replyMetadata = {
      provider: aiResult.provider,
      model: aiResult.model,
      isMock: aiResult.isMock,
      usedFallback: aiResult.usedFallback,
      matchedKnowledgeIds: matchedKnowledge.map((k) => k.id),
    };
  }

  let outboundExternalId: string | null = null;
  let outboundStatus: "SENT" | "DELIVERED" | "FAILED" = "DELIVERED";
  let outboundErrorCode: string | null = null;
  let outboundErrorDetails: string | null = null;

  if (transport) {
    const sendRes = await transport.sendText({
      businessId: business.id,
      toPhone: contact.phone,
      content: replyText,
      conversationId: conversation.id,
      phoneNumberId,
    });
    outboundExternalId = sendRes.externalMessageId;
    outboundStatus = sendRes.status;
    outboundErrorCode = sendRes.errorCode ?? null;
    outboundErrorDetails = sendRes.errorMessage ?? null;
  }

  const outboundMessage = await prisma.message.create({
    data: {
      businessId: business.id,
      conversationId: conversation.id,
      direction: "OUTBOUND",
      senderType: "BOT",
      provider,
      providerMessageId: outboundExternalId,
      content: replyText,
      status: outboundStatus,
      errorCode: outboundErrorCode,
      errorDetails: outboundErrorDetails,
      metadata: replyMetadata as object,
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessageAt: outboundMessage.createdAt,
      lastMessagePreview: outboundMessage.content.slice(0, 140),
    },
  });

  await recordUsage({
    businessId: business.id,
    eventType: "BOT_REPLY",
  });

  return {
    conversationId: conversation.id,
    inboundMessage,
    outboundMessage,
    pausedReason: null,
    isMockMode: isUsingMockAI(),
  };
}
