import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const hasAuthSecret = Boolean(process.env.AUTH_SECRET?.trim());

  if (!hasDatabaseUrl) {
    return NextResponse.json(
      {
        ok: false,
        hasDatabaseUrl: false,
        hasAuthSecret,
        dbConnected: false,
        schemaReady: false,
        error: "DATABASE_URL is missing in server environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    const userCount = await prisma.user.count();
    return NextResponse.json({
      ok: true,
      hasDatabaseUrl: true,
      hasAuthSecret,
      dbConnected: true,
      schemaReady: true,
      seededUsers: userCount,
    });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "DB_ERROR";
    return NextResponse.json(
      {
        ok: false,
        hasDatabaseUrl: true,
        hasAuthSecret,
        dbConnected: code !== "P1001" && code !== "P1000",
        schemaReady: false,
        errorCode: code,
      },
      { status: 503 }
    );
  }
}
