import crypto from "node:crypto";

/**
 * Verifies Meta's X-Hub-Signature-256 header against the raw request body
 * using constant-time comparison before any JSON parsing occurs.
 */
export function verifyMetaWebhookSignature(params: {
  rawBody: Buffer | Uint8Array | string;
  signatureHeader: string | null | undefined;
  appSecret: string | null | undefined;
}): boolean {
  const { rawBody, signatureHeader, appSecret } = params;

  if (!appSecret || !appSecret.trim()) return false;
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;

  const providedHex = signatureHeader.slice("sha256=".length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const expectedDigest = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest();

  const providedDigest = Buffer.from(providedHex, "hex");
  if (providedDigest.length !== expectedDigest.length) return false;

  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}
