import { apiClient } from "@/core/api/client";
import type {
  PublishEventPayload,
  PublishEventResult,
} from "../types/console.types";

export const consoleService = {
  async publishEvent(
    appKey: string,
    input: PublishEventPayload,
  ): Promise<PublishEventResult> {
    return apiClient.post<PublishEventResult>(
      "/events",
      {
        channel: input.channel,
        event: input.event,
        data: input.data,
        ...(input.excludeSocketId
          ? { excludeSocketId: input.excludeSocketId }
          : {}),
      },
      {
        headers: {
          "x-app-key": appKey,
          "x-app-secret": input.appSecret,
        },
      },
    );
  },
};
