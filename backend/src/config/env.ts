import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  API_VERSION: z
    .string()
    .trim()
    .regex(/^v\d+$/, "API_VERSION must be in the format v1, v2, etc.")
    .default("v1"),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine(
      (value) => value.startsWith("mysql://"),
      "DATABASE_URL must be a valid mysql:// connection string",
    ),
  DB_POOL_LIMIT: z.coerce.number().int().min(1).max(100).default(10),
  DB_ACQUIRE_TIMEOUT_MS: z.coerce.number().int().min(1000).default(10000),
  DB_IDLE_TIMEOUT_S: z.coerce.number().int().min(0).default(300),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN_SECONDS: z.coerce
    .number()
    .int()
    .min(60)
    .default(60 * 60 * 24 * 7),
  CORS_ORIGIN: z.string().min(1).default("*"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const formatted = parsed.error.flatten().fieldErrors;
    console.error("Invalid environment variables:", formatted);
    throw new Error("Invalid environment configuration");
  }

  return Object.freeze(parsed.data);
}

export const env: Env = loadEnv();
export const API_PREFIX = `/api/${env.API_VERSION}` as const;
