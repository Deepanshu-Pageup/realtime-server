import { z } from "zod";

const CHANNEL_REGEX = /^[a-zA-Z0-9_\-=@,.;]+$/;
const EVENT_REGEX = /^[a-zA-Z0-9_\-.:]+$/;

export const subscribeChannelSchema = z.object({
  channel: z
    .string()
    .trim()
    .min(1, "Channel name is required")
    .max(100, "Channel name must be at most 100 characters")
    .regex(CHANNEL_REGEX, "Invalid channel name characters"),
});

export const publishEventFormSchema = z.object({
  appSecret: z.string().trim().min(1, "App Secret is required"),
  channel: z
    .string()
    .trim()
    .min(1, "Channel is required")
    .max(100, "Channel must be at most 100 characters")
    .regex(CHANNEL_REGEX, "Invalid channel name characters"),
  event: z
    .string()
    .trim()
    .min(1, "Event name is required")
    .max(100, "Event name must be at most 100 characters")
    .regex(EVENT_REGEX, "Invalid event name characters"),
  dataJson: z.string().trim().min(1, "JSON payload is required"),
});
