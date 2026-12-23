import crypto from "node:crypto";
import type { App, Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../core/appError.js";
import { signPrivateChannel } from "../../core/auth.server.js";
import { channelManager } from "../../core/channelManager.js";
import {
  buildPaginationMeta,
  getPaginationOffset,
  type PaginatedResult,
} from "../../core/pagination.js";
import type {
  ChannelAuthInput,
  CreateAppInput,
  ListAppsInput,
} from "./apps.schema.js";

function generateAppKey(): string {
  return `pk_${crypto.randomBytes(12).toString("hex")}`;
}

function generateAppSecret(): string {
  return `sk_${crypto.randomBytes(24).toString("hex")}`;
}

export type AppPublicInfo = Pick<
  App,
  "id" | "name" | "appKey" | "isActive" | "createdAt" | "updatedAt"
>;

const appPublicSelect = {
  id: true,
  name: true,
  appKey: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AppSelect;

const APP_NAME_REGEX = /^[a-zA-Z0-9 _.-]+$/;

export function validateAppName(name: string): string {
  const trimmed = name.trim();

  if (trimmed.length === 0) {
    throw AppError.badRequest("Project name is required");
  }

  if (trimmed.length > 100) {
    throw AppError.badRequest("Project name must be at most 100 characters");
  }

  if (!APP_NAME_REGEX.test(trimmed)) {
    throw AppError.badRequest(
      "Project name may only contain letters, numbers, spaces, hyphens, underscores, and dots",
    );
  }

  return trimmed;
}

export async function createAppRecord(
  input: CreateAppInput,
  userId: string,
): Promise<App> {
  const name = validateAppName(input.name);

  return prisma.app.create({
    data: {
      name,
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
  const { page, limit, search, isActive, sortBy, sortOrder } = input;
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

  const orderBy: Prisma.AppOrderByWithRelationInput =
    sortBy === "name" ? { name: sortOrder } : { createdAt: sortOrder };

  const [items, total] = await prisma.$transaction([
    prisma.app.findMany({
      where,
      select: appPublicSelect,
      orderBy,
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

export async function authorizeChannel(
  id: string,
  userId: string,
  { socketId, channel }: ChannelAuthInput,
): Promise<string> {
  const app = await prisma.app.findFirst({
    where: { id, userId, deletedAt: null },
    select: { appSecret: true, isActive: true },
  });

  if (!app) {
    throw AppError.notFound("Project not found");
  }

  if (!app.isActive) {
    throw AppError.badRequest("Project is disabled");
  }

  return signPrivateChannel(app.appSecret, socketId, channel);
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

export async function rotateAppSecret(
  id: string,
  userId: string,
): Promise<App> {
  const existing = await prisma.app.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true, appKey: true },
  });

  if (!existing) {
    throw AppError.notFound("Project not found");
  }

  const updated = await prisma.app.update({
    where: { id },
    data: { appSecret: generateAppSecret() },
  });

  channelManager.disconnectApp(existing.appKey, 4003, "App secret rotated");

  return updated;
}
