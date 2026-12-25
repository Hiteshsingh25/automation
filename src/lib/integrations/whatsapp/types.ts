export interface NormalizedInboundMessage {
  kind: "inbound_text";
  phoneNumberId: string;
  wabaId: string | null;
  providerMessageId: string;
  fromWaId: string;
  contactName: string | null;
  textBody: string;
  timestamp: string | null;
}

export interface NormalizedStatusUpdate {
  kind: "status_update";
  phoneNumberId: string;
  providerMessageId: string;
  status: "SENT" | "DELIVERED" | "READ" | "FAILED";
  errorCode: string | null;
  errorTitle: string | null;
  timestamp: string | null;
}

export interface NormalizedWebhookEvents {
  inboundMessages: NormalizedInboundMessage[];
  statusUpdates: NormalizedStatusUpdate[];
  ignoredCount: number;
}

export interface WhatsAppSendResult {
  ok: boolean;
  providerMessageId: string | null;
  status: "SENT" | "FAILED";
  errorCode: string | null;
  errorMessage: string | null;
}
