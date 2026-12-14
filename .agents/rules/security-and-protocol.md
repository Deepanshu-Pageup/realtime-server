---
description: Tenant isolation, WebSocket close codes, wire protocol frames, HMAC-SHA256 private channel auth, and heartbeat cleanup rules.
---

# Security & Wire Protocol Rules

## 1. Multi-Tenant Isolation
- Every in-memory channel key MUST be namespaced as `${appKey}:${channelName}`.
- Never store or look up a raw `channelName` without the `appKey:` prefix.
- `POST /api/apps/:appId/events` must validate `x-app-secret` against the `App` record in MySQL and verify `App.isActive === true` before broadcasting.

## 2. WebSocket Handshake & Close Codes
- Endpoint path: `/ws?appKey=<APP_KEY>`.
- Missing `appKey` query parameter → close immediately with code `4001`.
- Unknown `appKey` or `isActive === false` → close immediately with code `4002`.
- On valid connection:
  - Assign `socketId = crypto.randomUUID()`.
  - Send:
    ```json
    { "type": "connection_established", "data": { "socketId": "<uuid>" } }
    ```

## 3. Private Channel Authentication (`private-*`)
- Any channel starting with `private-` requires `auth` in the `subscribe` frame.
- Compute expected signature using `HMAC_SHA256(appSecret, "${socketId}:${channel}")` (hex-encoded) and compare with `crypto.timingSafeEqual` (checking buffer lengths first to avoid `RangeError`).
- On failure, do **not** subscribe the socket; send:
  ```json
  { "type": "subscription_error", "channel": "<channel>", "error": "Unauthorized" }
  ```

## 4. Exact Wire Protocol Frames
- **Client → Server:**
  - `subscribe`: `{ "type": "subscribe", "channel": string, "auth"?: string }`
  - `unsubscribe`: `{ "type": "unsubscribe", "channel": string }`
  - `ping`: `{ "type": "ping" }`
- **Server → Client:**
  - `connection_established`: `{ "type": "connection_established", "data": { "socketId": string } }`
  - `subscription_succeeded`: `{ "type": "subscription_succeeded", "channel": string }`
  - `subscription_error`: `{ "type": "subscription_error", "channel": string, "error": string }`
  - `event`: `{ "type": "event", "channel": string, "event": string, "data": unknown }`
  - `pong`: `{ "type": "pong" }`

## 5. Heartbeat & Memory Cleanup
- Ping every connected socket every 30 seconds (`ws.ping()`).
- Track `isAlive` per socket; if no `pong` is received before the next 30s tick, call `ws.terminate()`.
- On `ws.on("close")`, remove the socket from all subscribed channels and delete any channel `Set` that becomes empty.
