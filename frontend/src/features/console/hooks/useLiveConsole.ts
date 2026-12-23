"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "@/core/config/env";
import {
  createRealtimeClient,
  type ConnectionState,
  type RealtimeChannel,
  type RealtimeClient,
  type WireFrameLog,
} from "@/core/realtime/realtimeClient";
import type {
  ChannelStatus,
  DevToolsLogDirection,
  DevToolsLogEntry,
} from "../types/console.types";

const MAX_LOG_ENTRIES = 30;

function trimOldLogs(entries: DevToolsLogEntry[], maxTotal: number): DevToolsLogEntry[] {
  if (entries.length <= maxTotal) {
    return entries;
  }

  // Keep marked logs and newest unmarked logs, dropping oldest unmarked logs from the bottom.
  const result: DevToolsLogEntry[] = [];
  let unmarkedKept = 0;
  const markedCount = entries.filter((entry) => entry.marked).length;
  const unmarkedBudget = Math.max(0, maxTotal - markedCount);

  for (const entry of entries) {
    if (entry.marked) {
      result.push(entry);
    } else if (unmarkedKept < unmarkedBudget) {
      result.push(entry);
      unmarkedKept += 1;
    }
  }

  return result;
}

function extractChannel(payload: unknown): string | undefined {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "channel" in payload &&
    typeof (payload as { channel?: unknown }).channel === "string"
  ) {
    return (payload as { channel: string }).channel;
  }
  return undefined;
}

export function useLiveConsole(
  appId: string,
  appKey: string,
  isActive: boolean,
) {
  const clientRef = useRef<RealtimeClient | null>(null);
  const channelsRef = useRef<Map<string, RealtimeChannel>>(new Map());
  const nextLogIdRef = useRef(0);

  const [connectionState, setConnectionState] = useState<ConnectionState>(
    isActive ? "connecting" : "disconnected",
  );
  const [socketId, setSocketId] = useState<string | null>(null);
  const [subscribedChannels, setSubscribedChannels] = useState<string[]>([]);
  const [logs, setLogs] = useState<DevToolsLogEntry[]>([]);
  const [wsError, setWsError] = useState<string | null>(null);
  const [channelStatus, setChannelStatus] = useState<
    Record<string, ChannelStatus>
  >({});

  const appendLog = useCallback((entry: Omit<DevToolsLogEntry, "id" | "marked">) => {
    // Not crypto.randomUUID(): browsers only expose it on HTTPS or localhost.
    nextLogIdRef.current += 1;
    const record: DevToolsLogEntry = {
      ...entry,
      id: `log-${nextLogIdRef.current}`,
      marked: false,
    };
    setLogs((prev) => trimOldLogs([record, ...prev], MAX_LOG_ENTRIES));
  }, []);

  useEffect(() => {
    const channelHandles = channelsRef.current;

    if (!isActive) {
      return;
    }

    const client = createRealtimeClient(appKey, {
      autoConnect: true,
      reconnect: true,
      // The console signs private channels for the project owner.
      authEndpoint: `${env.apiUrl}/apps/${encodeURIComponent(appId)}/channel-auth`,
      authCredentials: "include",
    });
    clientRef.current = client;

    const offState = client.onStateChange((nextState) => {
      setConnectionState(nextState);
      setSocketId(client.getSocketId());
      if (nextState === "connected") {
        setWsError(null);
      } else {
        // Every channel has to be joined again on the next connection.
        setChannelStatus({});
      }

      appendLog({
        direction: "system",
        type: `ws:${nextState}`,
        payload: {
          state: nextState,
          socketId: client.getSocketId(),
        },
        sizeBytes: 0,
        timestamp: new Date().toISOString(),
      });
    });

    const offFrame = client.onFrame((frame: WireFrameLog) => {
      const channel = extractChannel(frame.payload);
      if (channel !== undefined && frame.type === "subscription_succeeded") {
        setChannelStatus((prev) => ({ ...prev, [channel]: "joined" }));
      }
      appendLog({
        direction: frame.direction,
        type: frame.type,
        ...(channel !== undefined ? { channel } : {}),
        payload: frame.payload,
        sizeBytes: frame.sizeBytes,
        timestamp: frame.timestamp,
      });
    });

    const offSubError = client.onSubscriptionError((channel, error) => {
      setChannelStatus((prev) => ({ ...prev, [channel]: "refused" }));
      setWsError(`Subscription error on "${channel}": ${error}`);
    });

    const eventSource = new EventSource(
      `${env.apiUrl}/apps/${encodeURIComponent(appId)}/logs/stream`,
      { withCredentials: true },
    );

    eventSource.onmessage = (message) => {
      try {
        const event = JSON.parse(message.data as string) as {
          direction: DevToolsLogDirection;
          type: string;
          channel?: string;
          payload: unknown;
          timestamp: string;
        };
        const serialized = JSON.stringify(event.payload);
        appendLog({
          direction: event.direction,
          type: event.type,
          ...(event.channel !== undefined ? { channel: event.channel } : {}),
          payload: event.payload,
          sizeBytes: serialized.length,
          timestamp: event.timestamp,
        });
      } catch {
        // Ignore malformed SSE frames.
      }
    };

    return () => {
      offState();
      offFrame();
      offSubError();
      eventSource.close();
      channelHandles.clear();
      client.disconnect();
      clientRef.current = null;
    };
  }, [appId, appKey, isActive, appendLog]);

  const subscribeChannel = useCallback((channelName: string) => {
    const client = clientRef.current;
    if (!client || channelsRef.current.has(channelName)) {
      return;
    }

    setWsError(null);
    const channel = client.subscribe(channelName);
    channelsRef.current.set(channelName, channel);
    setSubscribedChannels(Array.from(channelsRef.current.keys()));
  }, []);

  const unsubscribeChannel = useCallback((channelName: string) => {
    const channel = channelsRef.current.get(channelName);
    if (!channel) {
      return;
    }

    channel.unsubscribe();
    channelsRef.current.delete(channelName);
    setChannelStatus((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([name]) => name !== channelName),
      ),
    );
    setSubscribedChannels(Array.from(channelsRef.current.keys()));
  }, []);

  const toggleMarkLog = useCallback((id: string) => {
    setLogs((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, marked: !item.marked } : item,
      ),
    );
  }, []);

  const clearLogs = useCallback((keepMarked = false) => {
    if (keepMarked) {
      setLogs((prev) => prev.filter((item) => item.marked));
      return;
    }
    setLogs([]);
  }, []);

  const logHttpPublish = useCallback(
    (channel: string, event: string, data: unknown, delivered: number) => {
      const payload = { channel, event, data, delivered };
      appendLog({
        direction: "system",
        type: "http:publish",
        channel,
        payload,
        sizeBytes: JSON.stringify(payload).length,
        timestamp: new Date().toISOString(),
      });
    },
    [appendLog],
  );

  const reconnect = useCallback(() => {
    const client = clientRef.current;
    if (!client) {
      return;
    }
    setWsError(null);
    client.disconnect();
    client.connect();
  }, []);

  return {
    connectionState,
    socketId,
    subscribedChannels,
    channelStatus,
    logs,
    wsError,
    subscribeChannel,
    unsubscribeChannel,
    toggleMarkLog,
    clearLogs,
    logHttpPublish,
    reconnect,
  };
}
