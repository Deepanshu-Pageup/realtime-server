export type DevToolsLogDirection = "sent" | "received" | "system";

export type DevToolsLogFilter = "all" | "sent" | "received" | "marked";

/** A channel with no status yet is still joining. */
export type ChannelStatus = "joined" | "refused";

export interface DevToolsLogEntry {
  id: string;
  direction: DevToolsLogDirection;
  type: string;
  channel?: string;
  payload: unknown;
  sizeBytes: number;
  timestamp: string;
  marked: boolean;
}

export interface PublishEventPayload {
  appSecret: string;
  channel: string;
  event: string;
  data: unknown;
  excludeSocketId?: string;
}

export interface PublishEventResult {
  ok: true;
  channel: string;
  event: string;
  delivered: number;
}
