import { z } from "zod";
import { paginationQuerySchema } from "../../core/pagination.js";

export const createAppSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required")
    .max(100, "Project name must be at most 100 characters"),
});

export const appIdParamSchema = z.object({
  id: z.string().uuid("Invalid app id"),
});

export const listAppsSchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).optional(),
  isActive: z.boolean().optional(),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const channelAuthSchema = z.object({
  socketId: z.string().min(1).max(100),
  channel: z
    .string()
    .max(100)
    .regex(/^private-[a-zA-Z0-9_\-=@,.;]+$/, "Not a private channel name"),
});

export type ChannelAuthInput = z.infer<typeof channelAuthSchema>;
export type CreateAppInput = z.infer<typeof createAppSchema>;
export type ListAppsInput = z.infer<typeof listAppsSchema>;
