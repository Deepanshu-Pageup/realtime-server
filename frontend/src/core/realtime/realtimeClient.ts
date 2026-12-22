import { env } from "@/core/config/env";
import {
  RealtimeClient,
  type RealtimeClientOptions,
} from "./websocket";

export type {
  ConnectionState,
  RealtimeChannel,
  RealtimeClient,
  RealtimeClientOptions,
} from "./websocket";

export function createRealtimeClient(
  appKey: string,
  options: RealtimeClientOptions = {},
): RealtimeClient {
  return new RealtimeClient(env.wsUrl, appKey, options);
}
