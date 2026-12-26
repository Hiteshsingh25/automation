import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export class AppError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, "CONFLICT");
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests. Please wait a moment and try again.") {
    super(message, 429, "RATE_LIMITED");
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    const msg = error.message || "";
    if (msg.includes("DATABASE_URL")) {
      return NextResponse.json(
        {
          error:
            "Database is not configured on this server (missing DATABASE_URL in environment variables).",
          code: "DB_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Database connection failed. Verify DATABASE_URL and ensure PostgreSQL is reachable.",
        code: "DB_UNREACHABLE",
      },
      { status: 503 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "A record with this unique value already exists.", code: "CONFLICT" },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Requested record was not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    if (error.code === "P2021" || error.code === "P2022") {
      return NextResponse.json(
        {
          error:
            "Database schema is not initialized. Run prisma migrate deploy and seed on your production database.",
          code: "DB_SCHEMA_MISSING",
        },
        { status: 503 }
      );
    }
  }

  if (
    error instanceof Error &&
    error.message.startsWith("Invalid environment configuration:")
  ) {
    return NextResponse.json(
      {
        error: error.message,
        code: "ENV_MISCONFIGURED",
      },
      { status: 503 }
    );
  }

  console.error("[API_ERROR]", error instanceof Error ? error.message : "Unknown error");
  return NextResponse.json(
    { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
