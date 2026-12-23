import { WebSocket } from "ws";

export type ManagedWebSocket = WebSocket & {
  socketId?: string;
};

export interface EventFrame<T = unknown> {
  type: "event";
  channel: string;
  event: string;
  data: T;
}

export interface ChannelStats {
  appKey: string;
  channels: number;
  connections: number;
}

export interface AppActivityEvent {
  direction: "sent" | "received" | "system";
  type: string;
  channel?: string;
  payload: unknown;
  timestamp: string;
}

export type AppActivityListener = (event: AppActivityEvent) => void;

export interface ChannelManagerContract {
  registerSocket(appKey: string, socket: ManagedWebSocket): void;
  subscribe(appKey: string, channel: string, socket: ManagedWebSocket): void;
  unsubscribe(appKey: string, channel: string, socket: ManagedWebSocket): void;
  broadcast<T = unknown>(
    appKey: string,
    channel: string,
    event: string,
    data: T,
    excludeSocketId?: string,
  ): number;
  getSubscribers(
    appKey: string,
    channel: string,
  ): ReadonlySet<ManagedWebSocket>;
  removeKey(appKey: string, channel?: string): number;
  removeSocket(socket: ManagedWebSocket): void;
  disconnectApp(appKey: string, code?: number, reason?: string): number;
  getStats(appKey: string): ChannelStats;
  onAppActivity(appKey: string, listener: AppActivityListener): () => void;
}

/**
 * In-memory multi-tenant channel registry and event broadcaster.
 * Every channel is namespaced as `${appKey}:${channel}` to enforce strict tenant isolation.
 */
export class ChannelManager implements ChannelManagerContract {
  private readonly channels = new Map<string, Set<ManagedWebSocket>>();
  private readonly socketChannels = new Map<ManagedWebSocket, Set<string>>();
  private readonly appSockets = new Map<string, Set<ManagedWebSocket>>();
  private readonly socketAppKey = new Map<ManagedWebSocket, string>();
  private readonly activityListeners = new Map<
    string,
    Set<AppActivityListener>
  >();

  onAppActivity(appKey: string, listener: AppActivityListener): () => void {
    let listeners = this.activityListeners.get(appKey);
    if (!listeners) {
      listeners = new Set<AppActivityListener>();
      this.activityListeners.set(appKey, listeners);
    }
    listeners.add(listener);

    return () => {
      const current = this.activityListeners.get(appKey);
      if (!current) {
        return;
      }
      current.delete(listener);
      if (current.size === 0) {
        this.activityListeners.delete(appKey);
      }
    };
  }

  private emitActivity(
    appKey: string,
    event: Omit<AppActivityEvent, "timestamp">,
  ): void {
    const listeners = this.activityListeners.get(appKey);
    if (!listeners || listeners.size === 0) {
      return;
    }

    const fullEvent: AppActivityEvent = {
      ...event,
      timestamp: new Date().toISOString(),
    };

    for (const listener of listeners) {
      try {
        listener(fullEvent);
      } catch {
        // Never let a monitor listener disrupt realtime delivery.
      }
    }
  }

  private buildKey(appKey: string, channel: string): string {
    return `${appKey}:${channel}`;
  }

  registerSocket(appKey: string, socket: ManagedWebSocket): void {
    let sockets = this.appSockets.get(appKey);
    if (!sockets) {
      sockets = new Set<ManagedWebSocket>();
      this.appSockets.set(appKey, sockets);
    }
    const isNew = !sockets.has(socket);
    sockets.add(socket);
    this.socketAppKey.set(socket, appKey);

    if (isNew) {
      this.emitActivity(appKey, {
        direction: "system",
        type: "client:connected",
        payload: { socketId: socket.socketId },
      });
    }
  }

  subscribe(appKey: string, channel: string, socket: ManagedWebSocket): void {
    this.registerSocket(appKey, socket);
    const key = this.buildKey(appKey, channel);

    let subscribers = this.channels.get(key);
    if (!subscribers) {
      subscribers = new Set<ManagedWebSocket>();
      this.channels.set(key, subscribers);
    }
    subscribers.add(socket);

    let keys = this.socketChannels.get(socket);
    if (!keys) {
      keys = new Set<string>();
      this.socketChannels.set(socket, keys);
    }
    keys.add(key);

    this.emitActivity(appKey, {
      direction: "received",
      type: "client:subscribe",
      channel,
      payload: { socketId: socket.socketId, channel },
    });
  }

  unsubscribe(
    appKey: string,
    channel: string,
    socket: ManagedWebSocket,
  ): void {
    const key = this.buildKey(appKey, channel);
    const subscribers = this.channels.get(key);

    if (subscribers) {
      subscribers.delete(socket);
      if (subscribers.size === 0) {
        this.channels.delete(key);
      }
    }

    const keys = this.socketChannels.get(socket);
    if (keys) {
      keys.delete(key);
      if (keys.size === 0) {
        this.socketChannels.delete(socket);
      }
    }

    this.emitActivity(appKey, {
      direction: "received",
      type: "client:unsubscribe",
      channel,
      payload: { socketId: socket.socketId, channel },
    });
  }

  broadcast<T = unknown>(
    appKey: string,
    channel: string,
    event: string,
    data: T,
    excludeSocketId?: string,
  ): number {
    const key = this.buildKey(appKey, channel);
    const subscribers = this.channels.get(key);

    const frame: EventFrame<T> = {
      type: "event",
      channel,
      event,
      data,
    };

    if (!subscribers || subscribers.size === 0) {
      this.emitActivity(appKey, {
        direction: "sent",
        type: `event:${event}`,
        channel,
        payload: { ...frame, delivered: 0 },
      });
      return 0;
    }

    const payload = JSON.stringify(frame);

    let delivered = 0;
    for (const socket of subscribers) {
      if (
        excludeSocketId !== undefined &&
        socket.socketId === excludeSocketId
      ) {
        continue;
      }
      if (socket.readyState !== WebSocket.OPEN) {
        continue;
      }

      try {
        socket.send(payload, (err) => {
          if (err) {
            console.error(`[WS Send Error] socket=${socket.socketId}`, err);
          }
        });
        delivered += 1;
      } catch (err) {
        console.error(`[WS Send Error] socket=${socket.socketId}`, err);
      }
    }

    this.emitActivity(appKey, {
      direction: "sent",
      type: `event:${event}`,
      channel,
      payload: { ...frame, delivered },
    });

    return delivered;
  }

  getSubscribers(
    appKey: string,
    channel: string,
  ): ReadonlySet<ManagedWebSocket> {
    const key = this.buildKey(appKey, channel);
    return new Set(this.channels.get(key));
  }

  /**
   * Removes a specific `${appKey}:${channel}` entry, or all channels belonging to `appKey`
   * when `channel` is omitted. Returns the number of channel keys removed.
   */
  removeKey(appKey: string, channel?: string): number {
    if (channel !== undefined) {
      const key = this.buildKey(appKey, channel);
      return this.deleteChannelKey(key) ? 1 : 0;
    }

    const prefix = `${appKey}:`;
    let removed = 0;
    for (const key of this.channels.keys()) {
      if (key.startsWith(prefix) && this.deleteChannelKey(key)) {
        removed += 1;
      }
    }

    return removed;
  }

  removeSocket(socket: ManagedWebSocket): void {
    const keys = this.socketChannels.get(socket);
    if (keys) {
      for (const key of keys) {
        const subscribers = this.channels.get(key);
        if (subscribers) {
          subscribers.delete(socket);
          if (subscribers.size === 0) {
            this.channels.delete(key);
          }
        }
      }
      this.socketChannels.delete(socket);
    }

    const appKey = this.socketAppKey.get(socket);
    if (appKey !== undefined) {
      const sockets = this.appSockets.get(appKey);
      if (sockets) {
        sockets.delete(socket);
        if (sockets.size === 0) {
          this.appSockets.delete(appKey);
        }
      }
      this.socketAppKey.delete(socket);
    }
  }

  /**
   * Evicts and closes all connected sockets for a tenant `appKey`
   * (e.g. when an app is disabled, deleted, or its secret is rotated).
   */
  disconnectApp(
    appKey: string,
    code = 4003,
    reason = "App disabled or deleted",
  ): number {
    this.removeKey(appKey);

    const sockets = this.appSockets.get(appKey);
    if (!sockets || sockets.size === 0) {
      return 0;
    }

    const targets = [...sockets];
    let disconnected = 0;

    for (const socket of targets) {
      this.removeSocket(socket);
      try {
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close(code, reason);
        }
      } catch {
        socket.terminate();
      }
      disconnected += 1;
    }

    this.appSockets.delete(appKey);
    return disconnected;
  }

  getStats(appKey: string): ChannelStats {
    const prefix = `${appKey}:`;
    let channels = 0;
    const uniqueSockets = new Set<ManagedWebSocket>();

    for (const [key, subscribers] of this.channels.entries()) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      channels += 1;
      for (const socket of subscribers) {
        uniqueSockets.add(socket);
      }
    }

    return {
      appKey,
      channels,
      connections: uniqueSockets.size,
    };
  }

  private deleteChannelKey(key: string): boolean {
    const subscribers = this.channels.get(key);
    if (!subscribers) {
      return false;
    }

    for (const socket of subscribers) {
      const keys = this.socketChannels.get(socket);
      if (keys) {
        keys.delete(key);
        if (keys.size === 0) {
          this.socketChannels.delete(socket);
        }
      }
    }

    this.channels.delete(key);
    return true;
  }
}

export const channelManager = new ChannelManager();
