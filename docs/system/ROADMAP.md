# Implementation Roadmap (AI Agent Execution Plan)

## Agent Rules & Constraints
- Follow `SYSTEM_WORKFLOW.md` strictly for naming, wire protocol frames, and folder structure.
- Complete one phase at a time. Verify acceptance criteria before moving to the next phase.
- Use Prisma 7 (`@prisma/client@7` and `@prisma/prisma7@7` with `npx prisma7 ...`) for MySQL compatibility with `prisma/schema.prisma`.
- Keep `channelManager.ts` completely independent of Express/HTTP so it can later be swapped for a Redis Pub/Sub adapter without modifying `wsServer.ts` or `events.routes.ts`.
- Do NOT introduce Redis, Docker, or horizontal scaling in Phases 1–5. Focus on a rock-solid single-server MVP.
- Use strict TypeScript (`strict: true`) with explicit interfaces for all WebSocket frames and HTTP payloads.

---

## Phase 1: Backend Foundation & Project Registry
**Goal:** Set up Express, TypeScript, MySQL, Prisma, and project key generation.

### Tasks
- [x] Initialize `server/` with TypeScript, Express, `ws`, `cors`, `dotenv`, `@prisma/client@7`, and `@prisma/prisma7@7`.
- [x] Run `npx prisma7 init --datasource-provider mysql`.
- [x] Create `prisma/schema.prisma` with the `App` model (`id`, `name`, `appKey`, `appSecret`, `isActive`, `createdAt`, `updatedAt`).
- [x] Run initial Prisma migration (`npx prisma7 migrate dev --name init_apps`).
- [x] Implement `src/config/db.ts` (Prisma client) and `src/config/env.ts` (validate `PORT`, `DATABASE_URL`).
- [x] Implement `src/http/apps.routes.ts`:
  - `POST /api/apps` — create project and generate `pk_*` / `sk_*` keys using `node:crypto`.
  - `GET /api/apps` — list all projects.
  - `PATCH /api/apps/:id/toggle` — enable/disable `isActive`.
  - `DELETE /api/apps/:id` — delete a project.

### Acceptance Criteria
- `POST /api/apps` returns `201` with generated `id`, `appKey`, and `appSecret`.
- `GET /api/apps` returns the persisted projects from MySQL.

---

## Phase 2: Core Realtime Engine (`channelManager` + `wsServer`)
**Goal:** Accept WebSocket connections, validate `appKey`, manage channels, and clean up dead sockets.

### Tasks
- [x] Build `src/core/channelManager.ts` with:
  - `subscribe(appKey, channel, ws)`
  - `unsubscribe(appKey, channel, ws)`
  - `removeSocket(ws)`
  - `broadcast(appKey, channel, event, data, excludeSocketId?)`
  - `getStats(appKey)` (active connections and channel counts)
- [x] Build `src/ws/wsServer.ts`:
  - Attach `WebSocketServer` to the shared `http.Server` on path `/ws`.
  - Validate `appKey` query param against MySQL on connection.
  - Assign `socketId` and send `connection_established` frame.
  - Route `subscribe`, `unsubscribe`, and `ping` frames.
  - Implement 30-second heartbeat (`ping`/`pong`) to terminate dead connections.
  - Clean up subscriptions on `close`.
- [x] Wire Express + `wsServer` together in `src/server.ts`.

### Acceptance Criteria
- Connecting with an invalid `appKey` closes immediately with code `4002`.
- Connecting with a valid `appKey` receives `connection_established` with a `socketId`.
- Disconnecting removes the socket from all channel sets in memory.

---

## Phase 3: Event Ingestion API & Private Channel Auth
**Goal:** Allow external backends to push events and secure private channels with HMAC-SHA256.

### Tasks
- [x] Build `src/core/auth.ts`:
  - `verifyChannelAuth(appSecret, socketId, channel, providedSignature): boolean` using `crypto.createHmac("sha256", appSecret)` and `crypto.timingSafeEqual`.
- [x] Update `wsServer.ts` `subscribe` handler:
  - If `channel.startsWith("private-")`, require and verify `msg.auth` before subscribing.
- [x] Build `src/http/events.routes.ts`:
  - `POST /api/apps/:appId/events` — verify `x-app-secret` header against `App.appSecret`, validate `{ channel, event, data }`, and call `channelManager.broadcast(...)`.

### Acceptance Criteria
- `POST /api/apps/:appId/events` with wrong secret returns `401`.
- Valid event POST delivers the JSON frame to all sockets subscribed to that `appKey:channel` and NOT to other apps using the same channel name.
- Subscribing to `private-test` without a valid HMAC signature returns `subscription_error`.

---

## Phase 4: Reusable Client SDK (`sdk/websocket.ts`)
**Goal:** Create a single drop-in TypeScript file usable in any frontend project.

### Tasks
- [x] Implement `RealtimeClient` class in `sdk/websocket.ts`:
  - Constructor: `(url: string, appKey: string, options?: { authEndpoint?: string })`.
  - Queue `subscribe()` calls made before the socket reaches `OPEN`.
  - Support `const ch = client.subscribe("room-1"); ch.bind("msg", cb); ch.unsubscribe();`.
  - Support `private-*` channels by automatically calling `authEndpoint` with `{ socketId, channel }` once `socketId` is received.
  - Implement automatic reconnection with exponential backoff + jitter, automatically re-subscribing to all active channels on reconnect.
  - Expose `disconnect()` and connection state listeners.

### Acceptance Criteria
- Dropping `websocket.ts` into a fresh React/Next.js app connects, subscribes, receives live events, and automatically recovers if the server restarts.

---

## Phase 5: Next.js Admin Dashboard
**Goal:** Build a clean UI to manage projects and test live events without Postman.

### Tasks
- [x] Initialize `dashboard/` with Next.js (App Router) + Tailwind CSS.
- [x] **Projects Page:** Table/cards listing all apps with a "Create Project" modal and one-click copy buttons for `appId`, `appKey`, and `appSecret`.
- [ ] **Project Detail & Live Event Console:**
  - Connect to the server using `sdk/websocket.ts` with the selected project's `appKey`.
  - UI to subscribe to any channel and view incoming live event frames in real time.
  - "Send Test Event" form that calls `POST /api/apps/:appId/events` to verify end-to-end delivery.

### Acceptance Criteria
- Developer can create a project in the UI, copy keys, subscribe to a test channel, trigger a test event, and see the payload appear live in the console.

---

## Phase 6: Future Scale & Production Hardening (Out of Scope for MVP)
- [ ] Cache `appKey` / `appSecret` lookups in Redis to remove MySQL queries from the WebSocket handshake path.
- [ ] Replace direct in-memory `broadcast()` with a **Redis Pub/Sub** adapter to support multiple WS server instances.
- [ ] Add per-app rate limiting and max payload size enforcement (e.g., 10KB limit).
- [ ] Add Presence Channels (`presence-*`) with Redis-backed member tracking.
- [ ] Publish `sdk/websocket.ts` as an npm package.