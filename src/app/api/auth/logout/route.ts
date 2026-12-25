import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";

export async function POST() {
  const user = await getSessionUser();
  await clearSessionCookie();
  if (user) {
    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_LOGOUT",
      targetType: "User",
      targetId: user.id,
    });
  }
  return NextResponse.json({ ok: true });
}
