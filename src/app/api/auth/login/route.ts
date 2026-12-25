import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { handleApiError, RateLimitError, UnauthorizedError } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address").transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`login:${ip}`, 25, 60_000);
    if (!limit.allowed) {
      throw new RateLimitError("Too many login attempts. Please wait a minute.");
    }

    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          include: {
            business: {
              select: { id: true, name: true, slug: true, status: true },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = await createSessionToken({
      sub: user.id,
      email: user.email,
      globalRole: user.globalRole,
    });
    await setSessionCookie(token);

    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_LOGIN",
      targetType: "User",
      targetId: user.id,
    });

    const activeBusiness = user.memberships.find((m) => m.business.status === "ACTIVE")?.business;
    const redirectTo =
      user.globalRole === "SUPER_ADMIN"
        ? "/super-admin"
        : activeBusiness
          ? `/app/${activeBusiness.slug}/dashboard`
          : "/login?error=no_active_workspace";

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        globalRole: user.globalRole,
        memberships: user.memberships.map((m) => ({
          id: m.id,
          role: m.role,
          business: m.business,
        })),
      },
      redirectTo,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
