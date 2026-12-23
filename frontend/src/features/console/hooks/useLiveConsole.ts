"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createRealtimeClient,
  type ConnectionState,
  type RealtimeChannel,
  type RealtimeClient,
  type WireFrameLog,
} from "@/core/realtime/realtimeClient";
import type { DevToolsLogEntry } from "../types/console.types";

const MAX_LOG_ENTRIES = 50;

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

export function useLiveConsole(appKey: string, isActive: boolean) {
  const clientRef = useRef<RealtimeClient | null>(null);
  const channelsRef = useRef<Map<string, RealtimeChannel>>(new Map());

  const [connectionState, setConnectionState] = useState<ConnectionState>(
    isActive ? "connecting" : "disconnected",
  );
  const [socketId, setSocketId] = useState<string | null>(null);
  const [subscribedChannels, setSubscribedChannels] = useState<string[]>([]);
  const [logs, setLogs] = useState<DevToolsLogEntry[]>([]);
  const [wsError, setWsError] = useState<string | null>(null);

  const appendLog = useCallback((entry: Omit<DevToolsLogEntry, "id" | "marked">) => {
    const record: DevToolsLogEntry = {
      ...entry,
      id: crypto.randomUUID(),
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
    });
    clientRef.current = client;

    const offState = client.onStateChange((nextState) => {
      setConnectionState(nextState);
      setSocketId(client.getSocketId());
      if (nextState === "connected") {
        setWsError(null);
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
      setWsError(`Subscription error on "${channel}": ${error}`);
    });

    return () => {
      offState();
      offFrame();
      offSubError();
      channelHandles.clear();
      client.disconnect();
      clientRef.current = null;
    };
  }, [appKey, isActive, appendLog]);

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

  const trimBottomLogs = useCallback((keepLatest = 10) => {
    setLogs((prev) => trimOldLogs(prev, keepLatest));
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
    logs,
    wsError,
    subscribeChannel,
    unsubscribeChannel,
    toggleMarkLog,
    clearLogs,
    trimBottomLogs,
    logHttpPublish,
    reconnect,
  };
}
