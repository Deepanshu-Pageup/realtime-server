# System Architecture & Workflow Specification

## 1. Project Overview
A self-hosted, multi-tenant, Pusher-like real-time WebSocket platform. Developers register projects on a dashboard to receive API credentials (`appId`, `appKey`, `appSecret`) and drop a reusable `websocket.ts` client into any frontend app to handle notifications, chat rooms, or real-time games without building custom WebSocket servers per project.

## 2. Tech Stack (Strict)
- **Backend Server:** Node.js, TypeScript, Express.js
- **WebSocket Engine:** `ws` (raw WebSockets — DO NOT use Socket.IO)
- **Database & ORM:** MySQL + Prisma ORM (v7 via `@prisma/client@7` and `@prisma/prisma7@7` for stable `schema.prisma` + MySQL support)
- **Dashboard UI:** Next.js (App Router), TypeScript, Tailwind CSS
- **Client SDK:** Zero-dependency TypeScript (`websocket.ts`) using native browser `WebSocket`
- **State Management (MVP):** In-memory `Map<string, Set<WebSocket>>` (single-server MVP; keep decoupled for future Redis Pub/Sub swap)

## 3. System Actors
1. **Developer (Admin):** Uses the Next.js Dashboard to create projects and copy credentials.
2. **Realtime Platform (This System):** Express + `ws` server that validates keys, holds WebSocket connections, manages channel subscriptions, and fans out events.
3. **Consumer Backend (External Project):** Any project backend that triggers real-time events via HTTP POST using `appId` and `appSecret`.
4. **Consumer Frontend (End-User Browser):** Uses `websocket.ts` with `appKey` to connect, subscribe to channels, and react to events.

---

## 4. Core Data Flows

### Flow A: Project Onboarding (REST)
1. Developer submits `{ name }` via Next.js Dashboard → `POST /api/apps`.
2. Express generates:
   - `id` (`cuid`)
   - `appKey` (`pk_` + 24 hex chars)
   - `appSecret` (`sk_` + 48 hex chars)
3. Record is saved in MySQL via Prisma and returned to the dashboard.

### Flow B: Client Connection & Handshake (WebSocket)
1. Frontend opens `ws://<host>/ws?appKey=<APP_KEY>`.
2. Server extracts `appKey` from query params and validates it against MySQL (`isActive === true`).
   - If missing or invalid: close socket immediately with code `4001` (missing) or `4002` (invalid).
3. Server assigns a unique `socketId` (`crypto.randomUUID()`) to the connection.
4. Server sends handshake frame:
   ```json
   { "type": "connection_established", "data": { "socketId": "<uuid>" } }
   ```

### Flow C: Channel Subscription (WebSocket)
- **Tenant Isolation Rule:** Every channel key in memory MUST be namespaced as `${appKey}:${channelName}` so projects can never receive each other's events.
- **Public Channels:**
  1. Client sends `{ "type": "subscribe", "channel": "chat-room-1" }`.
  2. Server adds socket to `channels.get("${appKey}:chat-room-1")`.
  3. Server responds with `{ "type": "subscription_succeeded", "channel": "chat-room-1" }`.
- **Private Channels (prefix: `private-`):**
  1. Client requests an HMAC signature from its own Consumer Backend (`POST /auth` with `socketId` + `channel`).
  2. Consumer Backend computes `HMAC_SHA256(appSecret, "${socketId}:${channel}")` and returns it.
  3. Client sends `{ "type": "subscribe", "channel": "private-user-42", "auth": "<signature>" }`.
  4. Realtime Server recomputes the HMAC using the project's stored `appSecret`. If valid, subscribes the socket; otherwise sends `{ "type": "subscription_error", "channel": "...", "error": "Unauthorized" }`.

### Flow D: Event Publishing & Fan-Out (HTTP → WebSocket)
1. Consumer Backend sends `POST /api/apps/:appId/events` with:
   - Header: `x-app-secret: <APP_SECRET>`
   - Body: `{ "channel": "chat-room-1", "event": "new-message", "data": { ... }, "excludeSocketId"?: "<uuid>" }`
2. Server validates `appId` and `appSecret` against MySQL.
3. Server looks up `${project.appKey}:${channel}` in the in-memory `ChannelManager`.
4. Server iterates over all connected sockets in that set (skipping `excludeSocketId` if provided) and sends:
   ```json
   { "type": "event", "channel": "chat-room-1", "event": "new-message", "data": { ... } }
   ```
5. Server returns `200 OK` `{ "ok": true, "delivered": <count> }`.

### Flow E: Heartbeat & Cleanup
1. Server pings connected sockets every 30 seconds (`ws.ping()`).
2. If a socket fails to respond with `pong` before the next interval, terminate it.
3. On `ws.on("close")`, remove the socket from all subscribed channels and delete empty channel sets to prevent memory leaks.

---

## 5. Wire Protocol Reference

### Client → Server Frames
| `type` | Payload | Description |
| :--- | :--- | :--- |
| `subscribe` | `{ type: "subscribe", channel: string, auth?: string }` | Join a channel |
| `unsubscribe` | `{ type: "unsubscribe", channel: string }` | Leave a channel |
| `ping` | `{ type: "ping" }` | Application-level keepalive |

### Server → Client Frames
| `type` | Payload | Description |
| :--- | :--- | :--- |
| `connection_established` | `{ type: "connection_established", data: { socketId: string } }` | Sent on valid connect |
| `subscription_succeeded` | `{ type: "subscription_succeeded", channel: string }` | Confirms channel join |
| `subscription_error` | `{ type: "subscription_error", channel: string, error: string }` | Auth or validation failure |
| `event` | `{ type: "event", channel: string, event: string, data: unknown }` | Broadcasted payload |
| `pong` | `{ type: "pong" }` | Response to client ping |

---

## 6. Target Repository Structure
```text
/
├── server/                     # Express + ws + Prisma backend
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts          # Env validation
│   │   │   └── db.ts           # Prisma singleton
│   │   ├── core/
│   │   │   ├── channelManager.ts  # In-memory Map & broadcast logic
│   │   │   └── auth.ts            # HMAC-SHA256 helper
│   │   ├── http/
│   │   │   ├── apps.routes.ts     # Project CRUD
│   │   │   └── events.routes.ts   # Event ingestion endpoint
│   │   ├── ws/
│   │   │   └── wsServer.ts        # WS lifecycle, routing, heartbeats
│   │   └── server.ts              # Unified http.Server (Express + ws)
│   └── package.json
├── sdk/
│   └── websocket.ts            # Drop-in client SDK for consumer frontends
└── dashboard/                  # Next.js App Router admin UI
    └── src/app/
```