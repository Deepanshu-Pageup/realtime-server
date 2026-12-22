import crypto from "node:crypto";
import type http from "node:http";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer, type RawData } from "ws";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import {
  channelManager,
  type ManagedWebSocket,
} from "../core/channelManager.js";
import { verifyChannelAuthentication } from "../core/auth.server.js";

const HEARTBEAT_INTERVAL_MS = 30_000;

interface AuthenticatedApp {
  id: string;
  appKey: string;
  appSecret: string;
  isActive: boolean;
}

type HeartbeatWebSocket = ManagedWebSocket & {
  isAlive?: boolean;
};

const clientFrameSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("subscribe"),
    channel: z.string().trim().min(1, "Channel name is required"),
    auth: z.string().optional(),
  }),
  z.object({
    type: z.literal("unsubscribe"),
    channel: z.string().trim().min(1, "Channel name is required"),
  }),
  z.object({
    type: z.literal("ping"),
  }),
]);

export type ClientFrame = z.infer<typeof clientFrameSchema>;

export type ServerFrame =
  | { type: "connection_established"; data: { socketId: string } }
  | { type: "subscription_succeeded"; channel: string }
  | { type: "subscription_error"; channel: string; error: string }
  | { type: "pong" };

function sendFrame(ws: WebSocket, frame: ServerFrame): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(frame));
  }
}

function rejectUpgrade(
  socket: Duplex,
  statusCode: number,
  statusText: string,
  message: string,
): void {
  const body = JSON.stringify({ ok: false, error: message });
  socket.write(
    `HTTP/1.1 ${statusCode} ${statusText}\r\n` +
      `Content-Type: application/json\r\n` +
      `Content-Length: ${Buffer.byteLength(body)}\r\n` +
      `Connection: close\r\n\r\n` +
      body,
  );
  socket.destroy();
}

function parseClientFrame(raw: RawData): ClientFrame | null {
  try {
    const text = typeof raw === "string" ? raw : raw.toString("utf8");
    const json: unknown = JSON.parse(text);
    const parsed = clientFrameSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export interface AttachedWebSocketServer {
  wss: WebSocketServer;
  close: () => Promise<void>;
}

export function attachWebSocketServer(
  server: http.Server,
): AttachedWebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  const heartbeatTimer = setInterval(() => {
    for (const client of wss.clients) {
      const ws = client as HeartbeatWebSocket;
      if (!ws.isAlive) {
        channelManager.removeSocket(ws);
        ws.terminate();
        continue;
      }

      ws.isAlive = false;
      ws.ping();
    }
  }, HEARTBEAT_INTERVAL_MS);
  heartbeatTimer.unref();

  wss.on(
    "connection",
    (
      rawWs: WebSocket,
      _req: http.IncomingMessage,
      app: AuthenticatedApp,
    ) => {
      const ws = rawWs as HeartbeatWebSocket;
      ws.socketId = crypto.randomUUID();
      ws.isAlive = true;
      channelManager.registerSocket(app.appKey, ws);

      sendFrame(ws, {
        type: "connection_established",
        data: { socketId: ws.socketId },
      });

      ws.on("pong", () => {
        ws.isAlive = true;
      });

      ws.on("message", (raw) => {
        const frame = parseClientFrame(raw);
        if (!frame) {
          return;
        }

        switch (frame.type) {
          case "subscribe": {
            if (frame.channel.startsWith("private-")) {
              const isAuthorized =
                ws.socketId !== undefined &&
                verifyChannelAuthentication(
                  app.appSecret,
                  ws.socketId,
                  frame.channel,
                  frame.auth,
                );

              if (!isAuthorized) {
                sendFrame(ws, {
                  type: "subscription_error",
                  channel: frame.channel,
                  error: "Unauthorized",
                });
                break;
              }
            }

            channelManager.subscribe(app.appKey, frame.channel, ws);
            sendFrame(ws, {
              type: "subscription_succeeded",
              channel: frame.channel,
            });
            break;
          }
          case "unsubscribe": {
            channelManager.unsubscribe(app.appKey, frame.channel, ws);
            break;
          }
          case "ping": {
            sendFrame(ws, { type: "pong" });
            break;
          }
        }
      });

      ws.on("close", () => {
        channelManager.removeSocket(ws);
      });

      ws.on("error", (err) => {
        console.error(`WebSocket error (${ws.socketId ?? "unknown"}):`, err);
        channelManager.removeSocket(ws);
      });
    },
  );

  server.on("upgrade", (req, socket, head) => {
    void (async () => {
      try {
        const url = new URL(
          req.url ?? "/",
          `http://${req.headers.host ?? "localhost"}`,
        );

        if (url.pathname !== "/ws") {
          rejectUpgrade(socket, 404, "Not Found", "WebSocket endpoint is /ws");
          return;
        }

        const appKey = url.searchParams.get("appKey")?.trim();
        if (!appKey) {
          rejectUpgrade(
            socket,
            400,
            "Bad Request",
            "Missing appKey query parameter",
          );
          return;
        }

        const app = await prisma.app.findFirst({
          where: { appKey, deletedAt: null },
          select: {
            id: true,
            appKey: true,
            appSecret: true,
            isActive: true,
          },
        });

        if (!app) {
          rejectUpgrade(socket, 401, "Unauthorized", "Invalid appKey");
          return;
        }

        if (!app.isActive) {
          rejectUpgrade(socket, 403, "Forbidden", "App is disabled");
          return;
        }

        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit("connection", ws, req, app);
        });
      } catch (err) {
        console.error("WebSocket upgrade error:", err);
        if (!socket.destroyed) {
          rejectUpgrade(
            socket,
            500,
            "Internal Server Error",
            "WebSocket handshake failed",
          );
        }
      }
    })();
  });

  const close = async (): Promise<void> => {
    clearInterval(heartbeatTimer);

    for (const client of wss.clients) {
      channelManager.removeSocket(client as HeartbeatWebSocket);
      client.close(1001, "Server shutting down");
    }

    await new Promise<void>((resolve, reject) => {
      wss.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  };

  return { wss, close };
}
