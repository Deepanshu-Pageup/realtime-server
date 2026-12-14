import crypto from "node:crypto";
import type { App } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../core/appError.js";
import {
  buildPaginationMeta,
  getPaginationOffset,
  type PaginatedResult,
  type PaginationQuery,
} from "../../core/pagination.js";
import type { CreateAppInput } from "./apps.schema.js";

function generateAppKey(): string {
  return `pk_${crypto.randomBytes(12).toString("hex")}`;
}

function generateAppSecret(): string {
  return `sk_${crypto.randomBytes(24).toString("hex")}`;
}

export async function createAppRecord(input: CreateAppInput): Promise<App> {
  return prisma.app.create({
    data: {
      name: input.name,
      appKey: generateAppKey(),
      appSecret: generateAppSecret(),
    },
  });
}

export async function listApps(
  query: PaginationQuery,
): Promise<PaginatedResult<App>> {
  const { page, limit } = query;
  const skip = getPaginationOffset(page, limit);

  const [items, total] = await prisma.$transaction([
    prisma.app.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.app.count(),
  ]);

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function toggleAppStatus(id: string): Promise<App> {
  const existing = await prisma.app.findUnique({ where: { id } });

  if (!existing) {
    throw AppError.notFound("Project not found");
  }

  return prisma.app.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });
}

export async function deleteAppRecord(id: string): Promise<void> {
  const existing = await prisma.app.findUnique({ where: { id } });

  if (!existing) {
    throw AppError.notFound("Project not found");
  }

  await prisma.app.delete({ where: { id } });
}
