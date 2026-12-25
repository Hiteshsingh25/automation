import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function recordAuditLog(params: {
  actorUserId?: string | null;
  businessId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId ?? null,
        businessId: params.businessId ?? null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        details: params.details,
      },
    });
  } catch (err) {
    console.error("[AUDIT_LOG_ERROR]", err instanceof Error ? err.message : "Failed to write audit log");
  }
}
