import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { verifyMetaWebhookSignature } from "@/lib/integrations/whatsapp/verify-signature";
import { normalizeMetaWebhookPayload } from "@/lib/integrations/whatsapp/normalize-webhook";
import { processNormalizedWebhookEvents } from "@/lib/integrations/whatsapp/webhook-processor";

/**
 * Meta Webhook Subscription Verification (Handshake)
 */
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const verifyToken = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");

  const expectedToken = getEnv().META_WEBHOOK_VERIFY_TOKEN;

  if (
    mode === "subscribe" &&
    expectedToken &&
    verifyToken === expectedToken &&
    challenge
  ) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

/**
 * Meta Webhook Event Callback
 * Verifies X-Hub-Signature-256 against raw request bytes BEFORE parsing JSON.
 */
export async function POST(req: NextRequest) {
  const rawBuffer = Buffer.from(await req.arrayBuffer());
  const signature = req.headers.get("x-hub-signature-256");
  const appSecret = getEnv().META_APP_SECRET;

  const valid = verifyMetaWebhookSignature({
    rawBody: rawBuffer,
    signatureHeader: signature,
    appSecret,
  });

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBuffer.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
  }

  const normalized = normalizeMetaWebhookPayload(payload);
  const summary = await processNormalizedWebhookEvents(normalized);

  return NextResponse.json({ ok: true, summary }, { status: 200 });
}
