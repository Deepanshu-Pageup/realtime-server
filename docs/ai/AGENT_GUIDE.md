# AI Agent Execution Guide

This document explains how AI agents should orient themselves, implement features, and verify changes in `d:\realtime-server`.

## 1. Source-of-Truth Documents

Read these files before making architectural or protocol changes:
1. [`docs/system/SYSTEM_WORKFLOW.md`](../system/SYSTEM_WORKFLOW.md) — Authoritative architecture, actors, data flows (Flows A–E), wire protocol frames, and target repository layout.
2. [`docs/system/ROADMAP.md`](../system/ROADMAP.md) — Phase-by-phase build order (Phases 1–5 MVP, Phase 6 future scale) and acceptance criteria.
3. [`AGENTS.md`](../../AGENTS.md) — Root-level agent contract and non-negotiable invariants.
4. [`.agents/rules/`](../../.agents/rules/) — Workspace rules automatically loaded by Antigravity.

---

## 2. Environment & Tooling Notes

- **Prisma 7 (`@prisma/client` + `@prisma/prisma7`):**
  - Configuration lives in [`backend/prisma7.config.ts`](../../backend/prisma7.config.ts) and [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma).
  - Run migrations and client generation from `backend/` with `npx prisma7`:
    ```powershell
    cd backend
    npx prisma7 migrate dev --name <migration_name>
    npx prisma7 generate
    ```
  - Generated client output in `backend/prisma/schema.prisma` is `../generated/prisma`. Keep `db.ts` imports aligned with the configured `output` path.
- **TypeScript (`backend/tsconfig.json`):**
  - `module: "nodenext"`, `verbatimModuleSyntax: true`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
  - Always use `import type { ... }` for type-only imports.
  - Guard indexed accesses and optional properties explicitly.

---

## 3. Data Flow Quick Reference

| Flow | Entry Point | Key Verification |
| :--- | :--- | :--- |
| **A. Project Onboarding** | `POST /api/apps` | Generates `cuid` `id`, `pk_*` (24 hex), `sk_*` (48 hex); persists to MySQL; returns `201`. |
| **B. WS Handshake** | `GET /ws?appKey=...` | Missing key → close `4001`; invalid/inactive key → close `4002`; valid → `connection_established` with `socketId`. |
| **C. Channel Subscribe** | WS frame `subscribe` | Namespaced as `${appKey}:${channel}`; `private-*` requires valid `HMAC_SHA256(appSecret, "${socketId}:${channel}")`. |
| **D. Event Fan-Out** | `POST /api/apps/:appId/events` | Validates `x-app-secret`; broadcasts to `${appKey}:${channel}` skipping `excludeSocketId`; returns `{ ok: true, delivered }`. |
| **E. Heartbeat & Cleanup** | 30s interval + `close` | Terminates sockets missing `pong`; removes socket from all channels and deletes empty `Set`s on `close`. |

---

## 4. Phase Verification Checklist

Before marking a phase complete in `ROADMAP.md`:
1. **Type-check:** Run `npx tsc --noEmit` with zero errors.
2. **Phase 1:** Confirm `POST /api/apps` returns `201`, `GET /api/apps` lists persisted records, and `PATCH /api/apps/:id/toggle` + `DELETE /api/apps/:id` work against MySQL.
3. **Phase 2:** Confirm WS close codes `4001` / `4002`, `connection_established` payload, and in-memory cleanup on disconnect.
4. **Phase 3:** Confirm `401` on invalid `x-app-secret`, cross-tenant isolation for identical channel names, and `subscription_error` on invalid `private-*` HMAC.
5. **Phase 4:** Confirm `sdk/websocket.ts` has zero external dependencies, queues pre-open subscriptions, handles `private-*` auth via `authEndpoint`, and re-subscribes after reconnect.
6. **Phase 5:** Confirm the Next.js dashboard can create a project, copy credentials, subscribe to a channel, send a test event, and display it live.
