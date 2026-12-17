import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client.js";
import { env } from "./env.js";

type MariaDbPoolConfig = Exclude<
  ConstructorParameters<typeof PrismaMariaDb>[0],
  string
>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function buildPoolConfig(databaseUrl: string): MariaDbPoolConfig {
  const parsed = new URL(databaseUrl);
  const database = parsed.pathname.replace(/^\//, "");

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    ...(parsed.username ? { user: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password
      ? { password: decodeURIComponent(parsed.password) }
      : {}),
    ...(database ? { database } : {}),
    connectionLimit: env.DB_POOL_LIMIT,
    acquireTimeout: env.DB_ACQUIRE_TIMEOUT_MS,
    idleTimeout: env.DB_IDLE_TIMEOUT_S,
    connectTimeout: 5000,
    resetAfterUse: true,
    allowPublicKeyRetrieval: true,
  };
}

function createPrismaClient(): PrismaClient {
  const poolConfig = buildPoolConfig(env.DATABASE_URL);
  const adapter = new PrismaMariaDb(poolConfig);

  return new PrismaClient({
    adapter,
    log:
      env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}