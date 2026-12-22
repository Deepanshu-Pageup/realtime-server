import crypto from "node:crypto";
import type { App, Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../core/appError.js";
import { channelManager } from "../../core/channelManager.js";
import {
  buildPaginationMeta,
  getPaginationOffset,
  type PaginatedResult,
} from "../../core/pagination.js";
import type { CreateAppInput, ListAppsInput } from "./apps.schema.js";

function generateAppKey(): string {
  return `pk_${crypto.randomBytes(12).toString("hex")}`;
}

function generateAppSecret(): string {
  return `sk_${crypto.randomBytes(24).toString("hex")}`;
}

export type AppPublicInfo = Pick<
  App,
  "id" | "name" | "isActive" | "createdAt" | "updatedAt"
>;

const appPublicSelect = {
  id: true,
  name: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AppSelect;

export async function createAppRecord(
  input: CreateAppInput,
  userId: string,
): Promise<App> {
  return prisma.app.create({
    data: {
      name: input.name,
      appKey: generateAppKey(),
      appSecret: generateAppSecret(),
      userId,
    },
  });
}

export async function listApps(
  input: ListAppsInput,
  userId: string,
): Promise<PaginatedResult<AppPublicInfo>> {
  const { page, limit, search, isActive } = input;
  const skip = getPaginationOffset(page, limit);

  const where: Prisma.AppWhereInput = { userId, deletedAt: null };

  if (search !== undefined) {
    where.OR = [
      { name: { contains: search } },
      { id: { contains: search } },
    ];
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [items, total] = await prisma.$transaction([
    prisma.app.findMany({
      where,
      select: appPublicSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.app.count({ where }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getAppById(
  id: string,
  userId: string,
): Promise<AppPublicInfo> {
  const app = await prisma.app.findFirst({
    where: { id, userId, deletedAt: null },
    select: appPublicSelect,
  });

  if (!app) {
    throw AppError.notFound("Project not found");
  }

  return app;
}

export async function toggleAppStatus(
  id: string,
  userId: string,
): Promise<AppPublicInfo> {
  const existing = await prisma.app.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true, appKey: true, isActive: true },
  });

  if (!existing) {
    throw AppError.notFound("Project not found");
  }

  const updated = await prisma.app.update({
    where: { id },
    data: { isActive: !existing.isActive },
    select: appPublicSelect,
  });

  if (!updated.isActive) {
    channelManager.disconnectApp(existing.appKey, 4003, "App disabled");
  }

  return updated;
}

export async function deleteAppRecord(id: string, userId: string): Promise<void> {
  const existing = await prisma.app.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true, appKey: true },
  });

  if (!existing) {
    throw AppError.notFound("Project not found");
  }

  await prisma.app.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false,
    },
  });

  channelManager.disconnectApp(existing.appKey, 4003, "App deleted");
}
