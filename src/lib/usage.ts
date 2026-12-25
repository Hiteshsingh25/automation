import type { UsageEventType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentPeriod } from "@/lib/utils";

export async function recordUsage(params: {
  businessId: string;
  eventType: UsageEventType;
  count?: number;
}): Promise<void> {
  try {
    await prisma.usageRecord.create({
      data: {
        businessId: params.businessId,
        eventType: params.eventType,
        count: params.count ?? 1,
        period: getCurrentPeriod(),
      },
    });
  } catch (err) {
    console.error("[USAGE_ERROR]", err instanceof Error ? err.message : "Failed to write usage record");
  }
}
