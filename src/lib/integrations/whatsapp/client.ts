import { getEnv } from "@/lib/env";
import type { WhatsAppSendResult } from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

function sanitizeErrorMessage(raw: unknown): string {
  if (typeof raw !== "string") return "WhatsApp Cloud API request failed";
  // Never echo bearer tokens or secrets if any appear in error strings
  return raw
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .slice(0, 240);
}

export function buildGraphMessagesUrl(
  phoneNumberId: string,
  graphVersion?: string
): string {
  const version = graphVersion || getEnv().META_GRAPH_API_VERSION;
  return `https://graph.facebook.com/${version}/${encodeURIComponent(phoneNumberId)}/messages`;
}

export async function postWhatsAppMessage(params: {
  phoneNumberId: string;
  accessToken: string;
  payload: Record<string, unknown>;
  graphVersion?: string;
}): Promise<WhatsAppSendResult> {
  const { phoneNumberId, accessToken, payload, graphVersion } = params;

  if (!phoneNumberId.trim() || !accessToken.trim()) {
    return {
      ok: false,
      providerMessageId: null,
      status: "FAILED",
      errorCode: "MISSING_CREDENTIALS",
      errorMessage: "WhatsApp Cloud API credentials are not configured.",
    };
  }

  const url = buildGraphMessagesUrl(phoneNumberId, graphVersion);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

    if (!response.ok) {
      const metaErr =
        data.error && typeof data.error === "object"
          ? (data.error as Record<string, unknown>)
          : null;
      const errorCode =
        metaErr?.code !== undefined ? String(metaErr.code) : `HTTP_${response.status}`;
      const errorMessage = sanitizeErrorMessage(metaErr?.message);
      return {
        ok: false,
        providerMessageId: null,
        status: "FAILED",
        errorCode,
        errorMessage,
      };
    }

    const messages = Array.isArray(data.messages) ? data.messages : [];
    const firstMsg =
      messages[0] && typeof messages[0] === "object"
        ? (messages[0] as Record<string, unknown>)
        : null;
    const providerMessageId =
      typeof firstMsg?.id === "string" ? firstMsg.id : null;

    return {
      ok: true,
      providerMessageId,
      status: "SENT",
      errorCode: null,
      errorMessage: null,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      providerMessageId: null,
      status: "FAILED",
      errorCode: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      errorMessage: isTimeout
        ? "WhatsApp Cloud API request timed out"
        : "Failed to reach WhatsApp Cloud API",
    };
  }
}
