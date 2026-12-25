import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { processInboundMessage } from "@/lib/bot/orchestrator";
import { WhatsAppCloudAdapter } from "./adapter";
import { normalizeWhatsAppPhone } from "./normalize-webhook";
import type { NormalizedWebhookEvents } from "./types";

export interface WebhookProcessSummary {
  processedMessages: number;
  deduplicatedMessages: number;
  statusUpdatesApplied: number;
  rejectedUnknownConnection: number;
  ignoredCount: number;
}

export async function processNormalizedWebhookEvents(
  events: NormalizedWebhookEvents
): Promise<WebhookProcessSummary> {
  const summary: WebhookProcessSummary = {
    processedMessages: 0,
    deduplicatedMessages: 0,
    statusUpdatesApplied: 0,
    rejectedUnknownConnection: 0,
    ignoredCount: events.ignoredCount,
  };

  const cloudAdapter = new WhatsAppCloudAdapter();

  // 1. Handle status updates (sent / delivered / read / failed)
  for (const st of events.statusUpdates) {
    const statusEventId = `status:${st.providerMessageId}:${st.status}`;
    const conn = await prisma.whatsAppConnection.findUnique({
      where: { phoneNumberId: st.phoneNumberId },
      select: { id: true, businessId: true, status: true },
    });

    try {
      await prisma.webhookEvent.create({
        data: {
          providerEventId: statusEventId,
          businessId: conn?.businessId ?? null,
          eventType: `message_status:${st.status}`,
          status: conn ? "PROCESSED" : "IGNORED",
          processedAt: new Date(),
        },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        continue;
      }
      throw err;
    }

    if (!conn) {
      summary.rejectedUnknownConnection += 1;
      continue;
    }

    const updated = await prisma.message.updateMany({
      where: {
        businessId: conn.businessId,
        providerMessageId: st.providerMessageId,
      },
      data: {
        status: st.status,
        ...(st.errorCode ? { errorCode: st.errorCode } : {}),
        ...(st.errorTitle ? { errorDetails: st.errorTitle } : {}),
      },
    });

    if (updated.count > 0) {
      summary.statusUpdatesApplied += updated.count;
    }

    await prisma.whatsAppConnection.update({
      where: { id: conn.id },
      data: {
        lastWebhookAt: new Date(),
        ...(st.status === "FAILED" && st.errorTitle
          ? { lastError: `${st.errorCode ?? "FAILED"}: ${st.errorTitle}`.slice(0, 240) }
          : {}),
      },
    });
  }

  // 2. Handle inbound text messages
  for (const msg of events.inboundMessages) {
    const conn = await prisma.whatsAppConnection.findUnique({
      where: { phoneNumberId: msg.phoneNumberId },
      include: {
        business: { select: { id: true, status: true } },
      },
    });

    // Reject unknown/inactive connections cleanly without falling back to another tenant
    if (
      !conn ||
      !["TESTING", "CONNECTED"].includes(conn.status) ||
      conn.business.status !== "ACTIVE"
    ) {
      try {
        await prisma.webhookEvent.create({
          data: {
            providerEventId: msg.providerMessageId,
            businessId: conn?.businessId ?? null,
            eventType: "inbound_message",
            status: "FAILED",
            errorCode: "UNKNOWN_OR_INACTIVE_CONNECTION",
            errorMessage:
              "No active WhatsApp connection matched the incoming phone_number_id.",
            processedAt: new Date(),
          },
        });
      } catch (err) {
        if (
          !(
            err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002"
          )
        ) {
          throw err;
        }
      }
      summary.rejectedUnknownConnection += 1;
      continue;
    }

    // Idempotency lock: insert WebhookEvent first under unique providerEventId
    let eventRecord;
    try {
      eventRecord = await prisma.webhookEvent.create({
        data: {
          providerEventId: msg.providerMessageId,
          businessId: conn.businessId,
          eventType: "inbound_message",
          status: "RECEIVED",
        },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        summary.deduplicatedMessages += 1;
        continue;
      }
      throw err;
    }

    try {
      const existingMessage = await prisma.message.findUnique({
        where: { providerMessageId: msg.providerMessageId },
        select: { id: true },
      });

      if (existingMessage) {
        await prisma.webhookEvent.update({
          where: { id: eventRecord.id },
          data: { status: "PROCESSED", processedAt: new Date() },
        });
        summary.deduplicatedMessages += 1;
        continue;
      }

      const result = await processInboundMessage({
        businessId: conn.businessId,
        contactPhone: normalizeWhatsAppPhone(msg.fromWaId),
        contactName: msg.contactName ?? undefined,
        content: msg.textBody,
        channel: "WHATSAPP_CLOUD",
        provider: "META_CLOUD_API",
        providerMessageId: msg.providerMessageId,
        phoneNumberId: msg.phoneNumberId,
        transport: cloudAdapter,
      });

      const outboundFailed = result.outboundMessage?.status === "FAILED";

      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: {
          status: outboundFailed ? "FAILED" : "PROCESSED",
          errorCode: result.outboundMessage?.errorCode ?? null,
          errorMessage: result.outboundMessage?.errorDetails ?? null,
          processedAt: new Date(),
        },
      });

      await prisma.whatsAppConnection.update({
        where: { id: conn.id },
        data: {
          lastWebhookAt: new Date(),
          lastError: outboundFailed
            ? `${result.outboundMessage?.errorCode ?? "SEND_FAILED"}: ${result.outboundMessage?.errorDetails ?? ""}`.slice(
                0,
                240
              )
            : null,
        },
      });

      summary.processedMessages += 1;
    } catch (err) {
      const safeErr =
        err instanceof Error ? err.message.slice(0, 200) : "Processing failed";
      await prisma.webhookEvent.update({
        where: { id: eventRecord.id },
        data: {
          status: "FAILED",
          errorCode: "PROCESSING_ERROR",
          errorMessage: safeErr,
          processedAt: new Date(),
        },
      });
      await prisma.whatsAppConnection.update({
        where: { id: conn.id },
        data: { lastWebhookAt: new Date(), lastError: safeErr },
      });
    }
  }

  return summary;
}
