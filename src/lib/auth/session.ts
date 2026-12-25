import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { GlobalRole } from "@prisma/client";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "wa_saas_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionTokenPayload {
  sub: string;
  email: string;
  globalRole: GlobalRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  globalRole: GlobalRole;
  memberships: Array<{
    id: string;
    businessId: string;
    role: "OWNER" | "AGENT";
    status: "ACTIVE" | "INVITED" | "DISABLED";
    business: {
      id: string;
      name: string;
      slug: string;
      status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
    };
  }>;
}

function getSigningKey(): Uint8Array {
  const secret = getEnv().AUTH_SECRET;
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionTokenPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    globalRole: payload.globalRole,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSigningKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.email !== "string") return null;
    const globalRole =
      payload.globalRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : "USER";
    return {
      sub: payload.sub,
      email: payload.email,
      globalRole,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const user = await prisma.user.findUnique({
    where: { id: verified.sub },
    select: {
      id: true,
      email: true,
      name: true,
      globalRole: true,
      isActive: true,
      memberships: {
        where: { status: "ACTIVE" },
        select: {
          id: true,
          businessId: true,
          role: true,
          status: true,
          business: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    globalRole: user.globalRole,
    memberships: user.memberships,
  };
}
