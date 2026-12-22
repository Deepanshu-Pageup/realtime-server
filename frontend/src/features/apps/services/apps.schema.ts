import { z } from "zod";

const APP_NAME_REGEX = /^[a-zA-Z0-9 _.-]+$/;

export const createAppFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required")
    .max(100, "Project name must be at most 100 characters")
    .regex(
      APP_NAME_REGEX,
      "Project name may only contain letters, numbers, spaces, hyphens, underscores, and dots",
    ),
});

export type CreateAppFormInput = z.infer<typeof createAppFormSchema>;
