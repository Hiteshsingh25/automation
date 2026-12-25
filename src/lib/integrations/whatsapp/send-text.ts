import { getEnv } from "@/lib/env";
import { postWhatsAppMessage } from "./client";
import type { WhatsAppSendResult } from "./types";

function stripPlusForMeta(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export async function sendWhatsAppText(params: {
  phoneNumberId: string;
  toPhone: string;
  body: string;
  accessToken?: string;
}): Promise<WhatsAppSendResult> {
  const env = getEnv();
  const token = params.accessToken ?? env.WHATSAPP_TEST_ACCESS_TOKEN;

  return postWhatsAppMessage({
    phoneNumberId: params.phoneNumberId,
    accessToken: token,
    payload: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: stripPlusForMeta(params.toPhone),
      type: "text",
      text: {
        preview_url: false,
        body: params.body,
      },
    },
  });
}

/**
 * Separate template sender (e.g. "hello_world" for initial Phase 2 verification)
 * so template sends remain distinct from normal 24h customer-service session replies.
 */
export async function sendWhatsAppTemplate(params: {
  phoneNumberId: string;
  toPhone: string;
  templateName: string;
  languageCode?: string;
  accessToken?: string;
}): Promise<WhatsAppSendResult> {
  const env = getEnv();
  const token = params.accessToken ?? env.WHATSAPP_TEST_ACCESS_TOKEN;

  return postWhatsAppMessage({
    phoneNumberId: params.phoneNumberId,
    accessToken: token,
    payload: {
      messaging_product: "whatsapp",
      to: stripPlusForMeta(params.toPhone),
      type: "template",
      template: {
        name: params.templateName,
        language: {
          code: params.languageCode ?? "en_US",
        },
      },
    },
  });
}
