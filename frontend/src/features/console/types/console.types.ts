export interface LiveEventLogEntry {
  id: string;
  channel: string;
  event: string;
  data: unknown;
  receivedAt: string;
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
