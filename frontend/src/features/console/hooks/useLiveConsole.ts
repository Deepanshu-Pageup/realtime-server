"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createRealtimeClient,
  type ConnectionState,
  type RealtimeChannel,
  type RealtimeClient,
} from "@/core/realtime/realtimeClient";
import type { LiveEventLogEntry } from "../types/console.types";

const MAX_LOG_ENTRIES = 100;

export function useLiveConsole(appKey: string, isActive: boolean) {
  const clientRef = useRef<RealtimeClient | null>(null);
  const channelsRef = useRef<Map<string, RealtimeChannel>>(new Map());

  const [connectionState, setConnectionState] = useState<ConnectionState>(
    isActive ? "connecting" : "disconnected",
  );
  const [socketId, setSocketId] = useState<string | null>(null);
  const [subscribedChannels, setSubscribedChannels] = useState<string[]>([]);
  const [events, setEvents] = useState<LiveEventLogEntry[]>([]);
  const [wsError, setWsError] = useState<string | null>(null);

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
    });

    const offSubError = client.onSubscriptionError((channel, error) => {
      setWsError(`Subscription error on "${channel}": ${error}`);
    });

    return () => {
      offState();
      offSubError();
      channelHandles.clear();
      client.disconnect();
      clientRef.current = null;
    };
  }, [appKey, isActive]);

  const subscribeChannel = useCallback((channelName: string) => {
    const client = clientRef.current;
    if (!client || channelsRef.current.has(channelName)) {
      return;
    }

    setWsError(null);
    const channel = client.subscribe(channelName);
    channel.bind<{ event: string; data: unknown }>("*", (payload) => {
      const entry: LiveEventLogEntry = {
        id: crypto.randomUUID(),
        channel: channelName,
        event: payload.event,
        data: payload.data,
        receivedAt: new Date().toISOString(),
      };
      setEvents((prev) => [entry, ...prev].slice(0, MAX_LOG_ENTRIES));
    });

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

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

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
    events,
    wsError,
    subscribeChannel,
    unsubscribeChannel,
    clearEvents,
    reconnect,
  };
}
