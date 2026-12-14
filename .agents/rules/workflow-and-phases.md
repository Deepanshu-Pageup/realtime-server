---
description: Phased execution discipline, acceptance verification, and SDK/Dashboard implementation rules.
---

# Workflow & Phased Execution Rules

## 1. Phase-by-Phase Execution
- Follow `docs/system/ROADMAP.md` strictly in order (Phase 1 → Phase 5).
- Complete all tasks in the current phase and verify every acceptance criterion before starting the next phase.
- Update checkboxes in `docs/system/ROADMAP.md` only after the corresponding implementation and verification actually pass.

## 2. HTTP & Event Ingestion Rules
- `POST /api/apps` must return HTTP `201` with `{ id, name, appKey, appSecret, isActive, createdAt, updatedAt }`.
- `POST /api/apps/:appId/events`:
  - Return `401` if `x-app-secret` is missing or invalid.
  - Return `404` if the app does not exist (or `403` if inactive).
  - Validate `{ channel, event, data }` and support optional `excludeSocketId`.
  - Return `200` with `{ ok: true, delivered: <count> }`.

## 3. Client SDK (`sdk/websocket.ts`) Rules
- Expose `RealtimeClient(url, appKey, options?: { authEndpoint?: string })`.
- Queue `subscribe()` calls made before the socket is `OPEN`, and flush them after `connection_established`.
- Support `channel.bind(event, cb)` and `channel.unsubscribe()`.
- For `private-*` channels, automatically `POST` `{ socketId, channel }` to `options.authEndpoint` once `socketId` is known.
- Implement automatic reconnect with exponential backoff + jitter and re-subscribe to all active channels on reconnect.
