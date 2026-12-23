export type ConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export type EventCallback<T = unknown> = (data: T) => void;

export type StateChangeListener = (state: ConnectionState) => void;

export type SubscriptionErrorListener = (
  channel: string,
  error: string,
) => void;

export interface WireFrameLog {
  direction: "sent" | "received";
  type: string;
  payload: unknown;
  sizeBytes: number;
  timestamp: string;
}

export type WireFrameListener = (entry: WireFrameLog) => void;

export interface RealtimeClientOptions {
  authEndpoint?: string;
  authHeaders?: Record<string, string>;
  /** Set to "include" when authEndpoint is on another origin and uses cookies. */
  authCredentials?: RequestCredentials;
  autoConnect?: boolean;
  reconnect?: boolean;
  minReconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  heartbeatIntervalMs?: number;
}

export type ClientFrame =
  | { type: "subscribe"; channel: string; auth?: string }
  | { type: "unsubscribe"; channel: string }
  | { type: "ping" };

export type ServerFrame =
  | { type: "connection_established"; data: { socketId: string } }
  | { type: "subscription_succeeded"; channel: string }
  | { type: "subscription_error"; channel: string; error: string }
  | { type: "unsubscribed"; channel: string }
  | { type: "event"; channel: string; event: string; data: unknown }
  | { type: "pong" }
  | { type: "error"; error: string };

export interface RealtimeChannel {
  readonly name: string;
  bind<T = unknown>(event: string, callback: EventCallback<T>): () => void;
  unbind(event: string, callback?: EventCallback<unknown>): void;
  unsubscribe(): void;
}

const WS_OPEN = 1;

interface InternalChannelState {
  listeners: Map<string, Set<EventCallback<unknown>>>;
  handle: RealtimeChannel;
}

function buildWebSocketUrl(baseUrl: string, appKey: string): string {
  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}appKey=${encodeURIComponent(appKey)}`;
}

export class RealtimeClient {
  private readonly url: string;
  private readonly appKey: string;
  private readonly authEndpoint: string | undefined;
  private readonly authHeaders: Record<string, string> | undefined;
  private readonly authCredentials: RequestCredentials;
  private readonly shouldReconnect: boolean;
  private readonly minReconnectDelayMs: number;
  private readonly maxReconnectDelayMs: number;
  private readonly heartbeatIntervalMs: number;

  private ws: WebSocket | null = null;
  private socketId: string | null = null;
  private state: ConnectionState = "idle";
  private manualDisconnect = false;
  private reconnectAttempt = 0;
  private connectionEpoch = 0;

  private reconnectTimer: ReturnType<typeof globalThis.setTimeout> | null =
    null;
  private heartbeatTimer: ReturnType<typeof globalThis.setInterval> | null =
    null;

  private readonly channels = new Map<string, InternalChannelState>();
  private readonly stateListeners = new Set<StateChangeListener>();
  private readonly subscriptionErrorListeners =
    new Set<SubscriptionErrorListener>();
  private readonly frameListeners = new Set<WireFrameListener>();

  constructor(
    url: string,
    appKey: string,
    options: RealtimeClientOptions = {},
  ) {
    this.url = url;
    this.appKey = appKey;
    this.authEndpoint = options.authEndpoint;
    this.authHeaders = options.authHeaders;
    this.authCredentials = options.authCredentials ?? "same-origin";
    this.shouldReconnect = options.reconnect ?? true;
    this.minReconnectDelayMs = options.minReconnectDelayMs ?? 1000;
    this.maxReconnectDelayMs = options.maxReconnectDelayMs ?? 30_000;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 25_000;

    if (options.autoConnect ?? true) {
      this.connect();
    }
  }

  getState(): ConnectionState {
    return this.state;
  }

  getSocketId(): string | null {
    return this.socketId;
  }

  onStateChange(listener: StateChangeListener): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  onSubscriptionError(listener: SubscriptionErrorListener): () => void {
    this.subscriptionErrorListeners.add(listener);
    return () => {
      this.subscriptionErrorListeners.delete(listener);
    };
  }

  onFrame(listener: WireFrameListener): () => void {
    this.frameListeners.add(listener);
    return () => {
      this.frameListeners.delete(listener);
    };
  }

  connect(): void {
    if (
      this.ws !== null &&
      (this.ws.readyState === WS_OPEN || this.ws.readyState === 0)
    ) {
      return;
    }

    this.manualDisconnect = false;
    this.clearReconnectTimer();
    this.connectionEpoch += 1;
    const epoch = this.connectionEpoch;

    this.setState(this.reconnectAttempt > 0 ? "reconnecting" : "connecting");

    const ws = new WebSocket(buildWebSocketUrl(this.url, this.appKey));
    this.ws = ws;

    ws.onopen = () => {
      if (epoch !== this.connectionEpoch) {
        return;
      }
      this.startHeartbeat();
    };

    ws.onmessage = (event) => {
      if (epoch !== this.connectionEpoch) {
        return;
      }
      this.handleRawMessage(event.data, epoch);
    };

    ws.onerror = () => {
      // `onclose` handles cleanup and reconnect scheduling.
    };

    ws.onclose = () => {
      if (epoch !== this.connectionEpoch) {
        return;
      }
      this.stopHeartbeat();
      this.ws = null;
      this.socketId = null;

      if (this.manualDisconnect || !this.shouldReconnect) {
        this.setState("disconnected");
        return;
      }

      this.scheduleReconnect();
    };
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.connectionEpoch += 1;
    this.reconnectAttempt = 0;
    this.clearReconnectTimer();
    this.stopHeartbeat();
    this.socketId = null;

    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.close(1000, "Client disconnected");
    }

    this.setState("disconnected");
  }

  subscribe(channelName: string): RealtimeChannel {
    const existing = this.channels.get(channelName);
    if (existing) {
      return existing.handle;
    }

    const listeners = new Map<string, Set<EventCallback<unknown>>>();

    const handle: RealtimeChannel = {
      name: channelName,
      bind: <T = unknown>(
        event: string,
        callback: EventCallback<T>,
      ): (() => void) => {
        let callbacks = listeners.get(event);
        if (!callbacks) {
          callbacks = new Set();
          listeners.set(event, callbacks);
        }
        const wrapped = callback as EventCallback<unknown>;
        callbacks.add(wrapped);

        return () => {
          handle.unbind(event, wrapped);
        };
      },
      unbind: (event: string, callback?: EventCallback<unknown>): void => {
        const callbacks = listeners.get(event);
        if (!callbacks) {
          return;
        }
        if (callback) {
          callbacks.delete(callback);
          if (callbacks.size === 0) {
            listeners.delete(event);
          }
        } else {
          listeners.delete(event);
        }
      },
      unsubscribe: (): void => {
        this.unsubscribe(channelName);
      },
    };

    this.channels.set(channelName, { listeners, handle });

    if (this.socketId !== null && this.ws?.readyState === WS_OPEN) {
      void this.sendSubscribe(channelName, this.socketId, this.connectionEpoch);
    }

    return handle;
  }

  unsubscribe(channelName: string): void {
    const removed = this.channels.delete(channelName);
    if (!removed) {
      return;
    }

    if (this.socketId !== null && this.ws?.readyState === WS_OPEN) {
      this.sendFrame({ type: "unsubscribe", channel: channelName });
    }
  }

  private setState(nextState: ConnectionState): void {
    if (this.state === nextState) {
      return;
    }
    this.state = nextState;
    for (const listener of this.stateListeners) {
      listener(nextState);
    }
  }

  private emitFrame(
    direction: "sent" | "received",
    type: string,
    payload: unknown,
    rawSizeBytes: number,
  ): void {
    if (this.frameListeners.size === 0) {
      return;
    }

    const entry: WireFrameLog = {
      direction,
      type,
      payload,
      sizeBytes: rawSizeBytes,
      timestamp: new Date().toISOString(),
    };

    for (const listener of this.frameListeners) {
      listener(entry);
    }
  }

  private sendFrame(frame: ClientFrame): void {
    if (this.ws && this.ws.readyState === WS_OPEN) {
      const serialized = JSON.stringify(frame);
      this.ws.send(serialized);
      this.emitFrame("sent", frame.type, frame, serialized.length);
    }
  }

  private handleRawMessage(rawData: unknown, epoch: number): void {
    if (typeof rawData !== "string") {
      return;
    }

    let frame: ServerFrame;
    try {
      frame = JSON.parse(rawData) as ServerFrame;
    } catch {
      return;
    }

    this.emitFrame("received", frame.type, frame, rawData.length);

    switch (frame.type) {
      case "connection_established": {
        this.socketId = frame.data.socketId;
        this.reconnectAttempt = 0;
        this.setState("connected");
        this.flushSubscriptions(frame.data.socketId, epoch);
        break;
      }
      case "event": {
        const channelState = this.channels.get(frame.channel);
        const callbacks = channelState?.listeners.get(frame.event);
        if (callbacks) {
          for (const cb of callbacks) {
            cb(frame.data);
          }
        }
        const wildcardCallbacks = channelState?.listeners.get("*");
        if (wildcardCallbacks) {
          for (const cb of wildcardCallbacks) {
            cb({ event: frame.event, data: frame.data });
          }
        }
        break;
      }
      case "subscription_error": {
        for (const listener of this.subscriptionErrorListeners) {
          listener(frame.channel, frame.error);
        }
        break;
      }
      case "subscription_succeeded":
      case "unsubscribed":
      case "pong":
      case "error": {
        break;
      }
    }
  }

  private flushSubscriptions(socketId: string, epoch: number): void {
    for (const channelName of this.channels.keys()) {
      void this.sendSubscribe(channelName, socketId, epoch);
    }
  }

  private async sendSubscribe(
    channelName: string,
    socketId: string,
    epoch: number,
  ): Promise<void> {
    if (!channelName.startsWith("private-")) {
      if (
        epoch === this.connectionEpoch &&
        this.channels.has(channelName) &&
        this.ws?.readyState === WS_OPEN
      ) {
        this.sendFrame({ type: "subscribe", channel: channelName });
      }
      return;
    }

    try {
      const auth = await this.authorizePrivateChannel(socketId, channelName);

      // Guard against unsubscribe, disconnect, or reconnect while auth was in flight.
      if (
        epoch !== this.connectionEpoch ||
        this.socketId !== socketId ||
        !this.channels.has(channelName) ||
        this.ws?.readyState !== WS_OPEN
      ) {
        return;
      }

      this.sendFrame({
        type: "subscribe",
        channel: channelName,
        auth,
      });
    } catch (err) {
      if (
        epoch !== this.connectionEpoch ||
        !this.channels.has(channelName)
      ) {
        return;
      }

      const message =
        err instanceof Error ? err.message : "Private channel authorization failed";
      for (const listener of this.subscriptionErrorListeners) {
        listener(channelName, message);
      }
    }
  }

  private async authorizePrivateChannel(
    socketId: string,
    channel: string,
  ): Promise<string> {
    if (!this.authEndpoint) {
      throw new Error(
        `authEndpoint is required to subscribe to private channel "${channel}"`,
      );
    }

    const response = await fetch(this.authEndpoint, {
      method: "POST",
      credentials: this.authCredentials,
      headers: {
        "Content-Type": "application/json",
        ...this.authHeaders,
      },
      body: JSON.stringify({ socketId, channel }),
    });

    if (!response.ok) {
      throw new Error(
        `Channel auth failed with HTTP ${response.status} for "${channel}"`,
      );
    }

    const payload = (await response.json()) as { auth?: unknown };
    if (typeof payload.auth !== "string" || payload.auth.length === 0) {
      throw new Error(`Invalid auth payload returned for "${channel}"`);
    }

    return payload.auth;
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    this.setState("reconnecting");

    const baseDelay = Math.min(
      this.maxReconnectDelayMs,
      this.minReconnectDelayMs * 2 ** this.reconnectAttempt,
    );
    this.reconnectAttempt += 1;

    // Apply jitter (50%–100% of exponential backoff) to avoid thundering herds.
    const delay = Math.round(baseDelay * (0.5 + Math.random() * 0.5));

    this.reconnectTimer = globalThis.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualDisconnect) {
        this.connect();
      }
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      globalThis.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = globalThis.setInterval(() => {
      this.sendFrame({ type: "ping" });
    }, this.heartbeatIntervalMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      globalThis.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}
