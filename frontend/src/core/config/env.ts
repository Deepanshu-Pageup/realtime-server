import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url("NEXT_PUBLIC_API_URL must be a valid URL")
    .default("http://localhost:3001/api/v1"),
  NEXT_PUBLIC_WS_URL: z
    .string()
    .refine(
      (value) => value.startsWith("ws://") || value.startsWith("wss://"),
      "NEXT_PUBLIC_WS_URL must start with ws:// or wss://",
    )
    .default("ws://localhost:3001/ws"),
});

export interface Env {
  readonly apiUrl: string;
  readonly wsUrl: string;
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);

/**
 * When the dashboard is opened by LAN IP (e.g. from a phone), a configured
 * `localhost` URL would point at the visitor's own device, and the login cookie
 * would be cross-site. Use the host the page was opened with instead.
 * Non-loopback (production) URLs are returned unchanged.
 */
function resolveLoopbackHost(configuredUrl: string): string {
  if (typeof window === "undefined") {
    return configuredUrl;
  }

  const url = new URL(configuredUrl);
  const pageHost = window.location.hostname;
  if (!LOOPBACK_HOSTS.has(url.hostname) || pageHost === url.hostname) {
    return configuredUrl;
  }

  url.hostname = pageHost;
  return url.toString();
}

function loadEnv(): Env {
  // Explicit property access is required so Next.js can inline NEXT_PUBLIC_* vars at build time.
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL,
  });

  if (!parsed.success) {
    const formatted = parsed.error.flatten().fieldErrors;
    console.error("Invalid frontend environment variables:", formatted);
    throw new Error("Invalid frontend environment configuration");
  }

  return Object.freeze({
    apiUrl: resolveLoopbackHost(parsed.data.NEXT_PUBLIC_API_URL),
    wsUrl: resolveLoopbackHost(parsed.data.NEXT_PUBLIC_WS_URL),
  });
}

export const env: Env = loadEnv();
