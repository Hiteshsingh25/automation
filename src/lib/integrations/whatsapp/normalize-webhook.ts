import type {
  NormalizedInboundMessage,
  NormalizedStatusUpdate,
  NormalizedWebhookEvents,
} from "./types";

function mapMetaStatus(
  status: unknown
): "SENT" | "DELIVERED" | "READ" | "FAILED" | null {
  switch (status) {
    case "sent":
      return "SENT";
    case "delivered":
      return "DELIVERED";
    case "read":
      return "READ";
    case "failed":
      return "FAILED";
    default:
      return null;
  }
}

export function normalizeWhatsAppPhone(waIdOrPhone: string): string {
  const trimmed = waIdOrPhone.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("+") ? trimmed : `+${trimmed.replace(/^\+/, "")}`;
}

export function normalizeMetaWebhookPayload(payload: unknown): NormalizedWebhookEvents {
  const inboundMessages: NormalizedInboundMessage[] = [];
  const statusUpdates: NormalizedStatusUpdate[] = [];
  let ignoredCount = 0;

  if (!payload || typeof payload !== "object") {
    return { inboundMessages, statusUpdates, ignoredCount };
  }

  const root = payload as Record<string, unknown>;
  const entries = Array.isArray(root.entry) ? root.entry : [];

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const entryObj = entry as Record<string, unknown>;
    const wabaId = typeof entryObj.id === "string" ? entryObj.id : null;
    const changes = Array.isArray(entryObj.changes) ? entryObj.changes : [];

    for (const change of changes) {
      if (!change || typeof change !== "object") continue;
      const changeObj = change as Record<string, unknown>;
      if (changeObj.field !== "messages") {
        ignoredCount += 1;
        continue;
      }

      const value =
        changeObj.value && typeof changeObj.value === "object"
          ? (changeObj.value as Record<string, unknown>)
          : null;
      if (!value) continue;

      const metadata =
        value.metadata && typeof value.metadata === "object"
          ? (value.metadata as Record<string, unknown>)
          : null;
      const phoneNumberId =
        typeof metadata?.phone_number_id === "string"
          ? metadata.phone_number_id.trim()
          : "";

      if (!phoneNumberId) {
        ignoredCount += 1;
        continue;
      }

      // Build contact display name lookup from value.contacts[]
      const contactsByWaId = new Map<string, string>();
      if (Array.isArray(value.contacts)) {
        for (const c of value.contacts) {
          if (!c || typeof c !== "object") continue;
          const cObj = c as Record<string, unknown>;
          const waId = typeof cObj.wa_id === "string" ? cObj.wa_id : "";
          const profile =
            cObj.profile && typeof cObj.profile === "object"
              ? (cObj.profile as Record<string, unknown>)
              : null;
          const name = typeof profile?.name === "string" ? profile.name.trim() : "";
          if (waId && name) contactsByWaId.set(waId, name);
        }
      }

      // Parse inbound messages
      if (Array.isArray(value.messages)) {
        for (const msg of value.messages) {
          if (!msg || typeof msg !== "object") continue;
          const msgObj = msg as Record<string, unknown>;
          const providerMessageId =
            typeof msgObj.id === "string" ? msgObj.id.trim() : "";
          const fromWaId =
            typeof msgObj.from === "string" ? msgObj.from.trim() : "";
          const msgType = msgObj.type;
          const textObj =
            msgObj.text && typeof msgObj.text === "object"
              ? (msgObj.text as Record<string, unknown>)
              : null;
          const textBody =
            typeof textObj?.body === "string" ? textObj.body.trim() : "";

          if (
            msgType === "text" &&
            providerMessageId &&
            fromWaId &&
            textBody
          ) {
            inboundMessages.push({
              kind: "inbound_text",
              phoneNumberId,
              wabaId,
              providerMessageId,
              fromWaId,
              contactName: contactsByWaId.get(fromWaId) ?? null,
              textBody,
              timestamp:
                typeof msgObj.timestamp === "string" ? msgObj.timestamp : null,
            });
          } else {
            ignoredCount += 1;
          }
        }
      }

      // Parse delivery/read/failed status updates
      if (Array.isArray(value.statuses)) {
        for (const st of value.statuses) {
          if (!st || typeof st !== "object") continue;
          const stObj = st as Record<string, unknown>;
          const providerMessageId =
            typeof stObj.id === "string" ? stObj.id.trim() : "";
          const mappedStatus = mapMetaStatus(stObj.status);
          if (!providerMessageId || !mappedStatus) {
            ignoredCount += 1;
            continue;
          }

          let errorCode: string | null = null;
          let errorTitle: string | null = null;
          if (Array.isArray(stObj.errors) && stObj.errors.length > 0) {
            const firstErr = stObj.errors[0] as Record<string, unknown>;
            if (firstErr?.code !== undefined) errorCode = String(firstErr.code);
            if (typeof firstErr?.title === "string") {
              errorTitle = firstErr.title.slice(0, 200);
            }
          }

          statusUpdates.push({
            kind: "status_update",
            phoneNumberId,
            providerMessageId,
            status: mappedStatus,
            errorCode,
            errorTitle,
            timestamp:
              typeof stObj.timestamp === "string" ? stObj.timestamp : null,
          });
        }
      }
    }
  }

  return { inboundMessages, statusUpdates, ignoredCount };
}
