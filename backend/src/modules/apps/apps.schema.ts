import { z } from "zod";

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

export type CreateAppInput = z.infer<typeof createAppSchema>;
