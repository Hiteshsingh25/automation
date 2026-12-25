import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET must be at least 16 characters")
    .default("dev-only-insecure-secret-change-in-env"),
  AI_PROVIDER: z.enum(["openai", "mock"]).default("openai"),
  OPENAI_API_KEY: z.string().optional().default(""),
  OPENAI_MODEL: z.string().optional().default("gpt-4o-mini"),
  DEMO_MODE: z
    .string()
    .optional()
    .default("true")
    .transform((v) => v !== "false"),
  APP_URL: z.string().optional().default("http://localhost:3000"),

  // Phase 2 Meta Cloud API configuration
  META_APP_ID: z.string().optional().default(""),
  META_APP_SECRET: z.string().optional().default(""),
  META_WEBHOOK_VERIFY_TOKEN: z.string().optional().default(""),
  META_GRAPH_API_VERSION: z
    .string()
    .regex(/^v\d+\.\d+$/, "META_GRAPH_API_VERSION must match vXX.X")
    .default("v27.0"),
  WHATSAPP_TEST_ACCESS_TOKEN: z.string().optional().default(""),
  WHATSAPP_TEST_PHONE_NUMBER_ID: z.string().optional().default(""),
  WHATSAPP_TEST_WABA_ID: z.string().optional().default(""),
  WHATSAPP_TEST_RECIPIENT: z.string().optional().default(""),
  APP_PUBLIC_URL: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET:
      process.env.AUTH_SECRET || "dev-only-insecure-secret-change-in-env",
    AI_PROVIDER: process.env.AI_PROVIDER || "openai",
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
    OPENAI_MODEL: process.env.OPENAI_MODEL || "gpt-4o-mini",
    DEMO_MODE: process.env.DEMO_MODE ?? "true",
    APP_URL: process.env.APP_URL || "http://localhost:3000",

    META_APP_ID: process.env.META_APP_ID || "",
    META_APP_SECRET: process.env.META_APP_SECRET || "",
    META_WEBHOOK_VERIFY_TOKEN: process.env.META_WEBHOOK_VERIFY_TOKEN || "",
    META_GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION || "v27.0",
    WHATSAPP_TEST_ACCESS_TOKEN: process.env.WHATSAPP_TEST_ACCESS_TOKEN || "",
    WHATSAPP_TEST_PHONE_NUMBER_ID: process.env.WHATSAPP_TEST_PHONE_NUMBER_ID || "",
    WHATSAPP_TEST_WABA_ID: process.env.WHATSAPP_TEST_WABA_ID || "",
    WHATSAPP_TEST_RECIPIENT: process.env.WHATSAPP_TEST_RECIPIENT || "",
    APP_PUBLIC_URL: process.env.APP_PUBLIC_URL || "",
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function isUsingMockAI(): boolean {
  const env = getEnv();
  return env.AI_PROVIDER === "mock" || !env.OPENAI_API_KEY.trim();
}
