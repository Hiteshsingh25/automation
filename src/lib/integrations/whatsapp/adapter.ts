import { sendWhatsAppText } from "./send-text";

export interface OutboundTransportPayload {
  businessId: string;
  toPhone: string;
  content: string;
  conversationId: string;
  phoneNumberId?: string;
}

export interface MessagingTransportAdapter {
  readonly channel: "SIMULATOR" | "WHATSAPP_CLOUD";
  sendText(payload: OutboundTransportPayload): Promise<{
    externalMessageId: string | null;
    status: "SENT" | "DELIVERED" | "FAILED";
    errorCode?: string | null;
    errorMessage?: string | null;
  }>;
}

export class SimulatorTransportAdapter implements MessagingTransportAdapter {
  readonly channel = "SIMULATOR" as const;

  async sendText(payload: OutboundTransportPayload) {
    return {
      externalMessageId: `sim_${payload.conversationId}_${Date.now()}`,
      status: "DELIVERED" as const,
    };
  }
}

export class WhatsAppCloudAdapter implements MessagingTransportAdapter {
  readonly channel = "WHATSAPP_CLOUD" as const;

  async sendText(payload: OutboundTransportPayload) {
    if (!payload.phoneNumberId) {
      return {
        externalMessageId: null,
        status: "FAILED" as const,
        errorCode: "MISSING_PHONE_NUMBER_ID",
        errorMessage: "No WhatsApp phoneNumberId is associated with this connection.",
      };
    }

    const res = await sendWhatsAppText({
      phoneNumberId: payload.phoneNumberId,
      toPhone: payload.toPhone,
      body: payload.content,
    });

    return {
      externalMessageId: res.providerMessageId,
      status: res.ok ? ("SENT" as const) : ("FAILED" as const),
      errorCode: res.errorCode,
      errorMessage: res.errorMessage,
    };
  }
}
