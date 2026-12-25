import crypto from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { verifyMetaWebhookSignature } from "@/lib/integrations/whatsapp/verify-signature";
import { normalizeMetaWebhookPayload } from "@/lib/integrations/whatsapp/normalize-webhook";
import {
  sendWhatsAppTemplate,
  sendWhatsAppText,
} from "@/lib/integrations/whatsapp/send-text";
import { resetEnvCache } from "@/lib/env";
import { GET as webhookGet, POST as webhookPost } from "@/app/api/webhooks/whatsapp/route";
import { processNormalizedWebhookEvents } from "@/lib/integrations/whatsapp/webhook-processor";
import { prisma } from "@/lib/prisma";

function signPayload(rawBody: string, secret: string): string {
  const hex = crypto
    .createHmac("sha256", secret)
    .update(Buffer.from(rawBody, "utf8"))
    .digest("hex");
  return `sha256=${hex}`;
}

describe("Phase 2 — Meta Signature Verification & Webhook Handshake", () => {
  beforeEach(() => {
    process.env.META_APP_SECRET = "test_meta_app_secret_12345";
    process.env.META_WEBHOOK_VERIFY_TOKEN = "test_verify_token_abc";
    process.env.META_GRAPH_API_VERSION = "v27.0";
    process.env.WHATSAPP_TEST_ACCESS_TOKEN = "EAAG_SECRET_TEST_TOKEN_DO_NOT_LEAK";
    resetEnvCache();
  });

  it("validates exact HMAC-SHA256 signature on raw body and rejects tampered body", () => {
    const raw = '{"object":"whatsapp_business_account","entry":[]}';
    const sig = signPayload(raw, "test_meta_app_secret_12345");

    expect(
      verifyMetaWebhookSignature({
        rawBody: Buffer.from(raw, "utf8"),
        signatureHeader: sig,
        appSecret: "test_meta_app_secret_12345",
      })
    ).toBe(true);

    expect(
      verifyMetaWebhookSignature({
        rawBody: Buffer.from(raw + " ", "utf8"),
        signatureHeader: sig,
        appSecret: "test_meta_app_secret_12345",
      })
    ).toBe(false);

    expect(
      verifyMetaWebhookSignature({
        rawBody: Buffer.from(raw, "utf8"),
        signatureHeader: "sha256=bad",
        appSecret: "test_meta_app_secret_12345",
      })
    ).toBe(false);
  });

  it("GET /api/webhooks/whatsapp returns challenge (200) on valid verify token and 403 on mismatch", async () => {
    const okReq = new NextRequest(
      "https://example.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=test_verify_token_abc&hub.challenge=123456789"
    );
    const okRes = await webhookGet(okReq);
    expect(okRes.status).toBe(200);
    expect(await okRes.text()).toBe("123456789");

    const badReq = new NextRequest(
      "https://example.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123456789"
    );
    const badRes = await webhookGet(badReq);
    expect(badRes.status).toBe(403);
  });

  it("POST /api/webhooks/whatsapp rejects missing or invalid signature with 401 before JSON parse", async () => {
    const invalidJson = "{not-valid-json";
    const req = new NextRequest("https://example.com/api/webhooks/whatsapp", {
      method: "POST",
      headers: { "x-hub-signature-256": "sha256=0000" },
      body: invalidJson,
    });
    const res = await webhookPost(req);
    expect(res.status).toBe(401);
  });
});

describe("Phase 2 — Webhook Event Normalization & Cloud API Client", () => {
  beforeEach(() => {
    process.env.META_GRAPH_API_VERSION = "v27.0";
    process.env.WHATSAPP_TEST_ACCESS_TOKEN = "EAAG_SECRET_TEST_TOKEN_DO_NOT_LEAK";
    resetEnvCache();
  });

  it("normalizes multi-entry inbound text messages and status updates while ignoring unsupported types", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "waba_1",
          changes: [
            {
              field: "messages",
              value: {
                metadata: { phone_number_id: "pn_123" },
                contacts: [{ wa_id: "15550001111", profile: { name: "Alex Demo" } }],
                messages: [
                  {
                    id: "wamid.msg1",
                    from: "15550001111",
                    timestamp: "1735000000",
                    type: "text",
                    text: { body: "What are your Friday hours?" },
                  },
                  {
                    id: "wamid.img1",
                    from: "15550001111",
                    type: "image",
                  },
                ],
                statuses: [
                  {
                    id: "wamid.out1",
                    status: "delivered",
                    timestamp: "1735000005",
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const normalized = normalizeMetaWebhookPayload(payload);
    expect(normalized.inboundMessages).toHaveLength(1);
    expect(normalized.inboundMessages[0]).toMatchObject({
      phoneNumberId: "pn_123",
      providerMessageId: "wamid.msg1",
      fromWaId: "15550001111",
      contactName: "Alex Demo",
      textBody: "What are your Friday hours?",
    });
    expect(normalized.statusUpdates).toHaveLength(1);
    expect(normalized.statusUpdates[0]).toMatchObject({
      providerMessageId: "wamid.out1",
      status: "DELIVERED",
    });
    expect(normalized.ignoredCount).toBe(1);
  });

  it("sends hello_world template and session text via Graph API v27.0 and redacts bearer tokens in errors", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({ messages: [{ id: "wamid.tpl_123" }] }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const tplRes = await sendWhatsAppTemplate({
      phoneNumberId: "999888777",
      toPhone: "+1-555-010-2222",
      templateName: "hello_world",
    });
    expect(tplRes.ok).toBe(true);
    expect(tplRes.providerMessageId).toBe("wamid.tpl_123");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://graph.facebook.com/v27.0/999888777/messages",
      expect.objectContaining({ method: "POST" })
    );

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 190,
            message: "Invalid OAuth access token Bearer EAAG_SECRET_TEST_TOKEN_DO_NOT_LEAK",
          },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );

    const errRes = await sendWhatsAppText({
      phoneNumberId: "999888777",
      toPhone: "+15550102222",
      body: "Test reply",
    });
    expect(errRes.ok).toBe(false);
    expect(errRes.status).toBe("FAILED");
    expect(errRes.errorCode).toBe("190");
    expect(errRes.errorMessage).not.toContain("EAAG_SECRET_TEST_TOKEN_DO_NOT_LEAK");

    vi.unstubAllGlobals();
  });
});

describe("Phase 2 — Database Webhook Round Trip, Idempotency, Takeover & Unknown Phone Rejection", () => {
  const testPhoneNumberId = `test_pn_${Date.now()}`;
  const testSenderPhone = "15557778899";
  const createdEventIds: string[] = [];
  let testBusinessId: string | null = null;
  let originalConnection: {
    phoneNumberId: string | null;
    status: string;
    wabaId: string | null;
  } | null = null;

  afterAll(async () => {
    if (!process.env.DATABASE_URL) return;
    if (testBusinessId) {
      await prisma.message.deleteMany({
        where: {
          businessId: testBusinessId,
          provider: "META_CLOUD_API",
        },
      });
      await prisma.conversation.deleteMany({
        where: {
          businessId: testBusinessId,
          channel: "WHATSAPP_CLOUD",
        },
      });
      await prisma.contact.deleteMany({
        where: {
          businessId: testBusinessId,
          phone: `+${testSenderPhone}`,
        },
      });
      if (originalConnection) {
        await prisma.whatsAppConnection.update({
          where: { businessId: testBusinessId },
          data: {
            phoneNumberId: originalConnection.phoneNumberId,
            status: originalConnection.status,
            wabaId: originalConnection.wabaId,
            lastError: null,
          },
        });
      }
    }
    if (createdEventIds.length > 0) {
      await prisma.webhookEvent.deleteMany({
        where: { providerEventId: { in: createdEventIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("rejects unknown phone_number_id, deduplicates inbound webhooks, routes through bot, and respects human takeover", async () => {
    if (!process.env.DATABASE_URL) return;

    process.env.META_GRAPH_API_VERSION = "v27.0";
    process.env.WHATSAPP_TEST_ACCESS_TOKEN = "EAAG_TEST_TOKEN";
    resetEnvCache();

    const biz = await prisma.business.findUnique({
      where: { slug: "spice-garden-bistro" },
      include: { whatsappConnection: true },
    });
    expect(biz).toBeTruthy();
    if (!biz) return;

    testBusinessId = biz.id;
    originalConnection = biz.whatsappConnection
      ? {
          phoneNumberId: biz.whatsappConnection.phoneNumberId,
          status: biz.whatsappConnection.status,
          wabaId: biz.whatsappConnection.wabaId,
        }
      : null;

    await prisma.whatsAppConnection.upsert({
      where: { businessId: biz.id },
      update: {
        phoneNumberId: testPhoneNumberId,
        status: "TESTING",
        wabaId: "test_waba_1",
      },
      create: {
        businessId: biz.id,
        phoneNumberId: testPhoneNumberId,
        status: "TESTING",
        wabaId: "test_waba_1",
      },
    });

    // 1. Unknown phone_number_id rejected without fallback
    const unknownEventId = `wamid.unknown_${Date.now()}`;
    createdEventIds.push(unknownEventId);
    const unknownRes = await processNormalizedWebhookEvents({
      inboundMessages: [
        {
          kind: "inbound_text",
          phoneNumberId: "unregistered_phone_id_999",
          wabaId: "waba_x",
          providerMessageId: unknownEventId,
          fromWaId: testSenderPhone,
          contactName: "Unknown Caller",
          textBody: "Hello?",
          timestamp: null,
        },
      ],
      statusUpdates: [],
      ignoredCount: 0,
    });
    expect(unknownRes.rejectedUnknownConnection).toBe(1);
    expect(unknownRes.processedMessages).toBe(0);

    // 2. Valid inbound message -> Phase 1 bot reply -> mocked Cloud API outbound send
    const outboundProviderId = `wamid.out_${Date.now()}`;
    const inboundId1 = `wamid.in1_${Date.now()}`;
    createdEventIds.push(inboundId1, `status:${outboundProviderId}:DELIVERED`);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ messages: [{ id: outboundProviderId }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const inboundEvent = {
      inboundMessages: [
        {
          kind: "inbound_text" as const,
          phoneNumberId: testPhoneNumberId,
          wabaId: "test_waba_1",
          providerMessageId: inboundId1,
          fromWaId: testSenderPhone,
          contactName: "WhatsApp Tester",
          textBody: "Do you have vegan options?",
          timestamp: null,
        },
      ],
      statusUpdates: [],
      ignoredCount: 0,
    };

    const firstPass = await processNormalizedWebhookEvents(inboundEvent);
    expect(firstPass.processedMessages).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 3. Duplicate webhook retry -> deduplicated, no second bot reply
    const duplicatePass = await processNormalizedWebhookEvents(inboundEvent);
    expect(duplicatePass.deduplicatedMessages).toBe(1);
    expect(duplicatePass.processedMessages).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 4. Status update webhook updates outbound message delivery status
    const statusPass = await processNormalizedWebhookEvents({
      inboundMessages: [],
      statusUpdates: [
        {
          kind: "status_update",
          phoneNumberId: testPhoneNumberId,
          providerMessageId: outboundProviderId,
          status: "DELIVERED",
          errorCode: null,
          errorTitle: null,
          timestamp: null,
        },
      ],
      ignoredCount: 0,
    });
    expect(statusPass.statusUpdatesApplied).toBe(1);

    const updatedOutbound = await prisma.message.findUnique({
      where: { providerMessageId: outboundProviderId },
    });
    expect(updatedOutbound?.status).toBe("DELIVERED");
    expect(updatedOutbound?.content.toLowerCase()).toContain("vegan");

    // 5. Human takeover suppresses automated reply
    if (updatedOutbound) {
      await prisma.conversation.update({
        where: { id: updatedOutbound.conversationId },
        data: { automationPaused: true },
      });
    }

    const inboundId2 = `wamid.in2_${Date.now()}`;
    createdEventIds.push(inboundId2);
    const takeoverPass = await processNormalizedWebhookEvents({
      inboundMessages: [
        {
          kind: "inbound_text",
          phoneNumberId: testPhoneNumberId,
          wabaId: "test_waba_1",
          providerMessageId: inboundId2,
          fromWaId: testSenderPhone,
          contactName: "WhatsApp Tester",
          textBody: "Are you still there?",
          timestamp: null,
        },
      ],
      statusUpdates: [],
      ignoredCount: 0,
    });
    expect(takeoverPass.processedMessages).toBe(1);
    // Still only 1 outbound fetch call total because automationPaused suppressed reply!
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });
});
