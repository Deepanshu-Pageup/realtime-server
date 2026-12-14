---
description: Strict tech stack, TypeScript compiler options, Prisma 7 usage, and architectural boundaries for the realtime-server MVP.
---

# Architecture & Tech Stack Rules

## 1. Approved Stack Only
- **WebSockets:** Use `ws` (`WebSocketServer` attached to Node's `http.Server` on `/ws`). **Never** install or use `socket.io` or `socket.io-client`.
- **HTTP Server:** Use Express.js v5 with TypeScript.
- **Database & ORM:** Use MySQL with Prisma 7 (`@prisma/client` and `@prisma/prisma7`).
  - Always invoke Prisma CLI via `npx prisma7 ...` (configured by `prisma7.config.ts`).
  - Do not downgrade Prisma or switch to SQLite/PostgreSQL.
- **Client SDK (`sdk/websocket.ts`):** Must remain a single, zero-dependency TypeScript file using native browser `WebSocket`. Do not import Node-only modules (`node:crypto`, `ws`, etc.) in `sdk/websocket.ts`.
- **Dashboard (`dashboard/`):** Use Next.js (App Router), TypeScript, and Tailwind CSS.

## 2. MVP Scope & Decoupling
- **No Premature Infra:** Do **not** add Redis, BullMQ, Docker, or multi-instance clustering during Phases 1–5.
- **Decouple `ChannelManager`:** `src/core/channelManager.ts` must only manage in-memory `Map<string, Set<WebSocket>>` subscriptions and broadcasting. It must not import `express`, `Request`, `Response`, or Prisma.
- **Key Generation:** Use `node:crypto` for generating:
  - `appKey`: `pk_` + 24 hex characters (`randomBytes(12).toString("hex")`)
  - `appSecret`: `sk_` + 48 hex characters (`randomBytes(24).toString("hex")`)

## 3. TypeScript Discipline
- Follow `tsconfig.json` strict flags:
  - `strict: true`
  - `noUncheckedIndexedAccess: true`
  - `exactOptionalPropertyTypes: true`
  - `verbatimModuleSyntax: true` (use `import type` for type-only imports)
- Define explicit TypeScript interfaces/discriminated unions for all WebSocket frames and HTTP payloads. Avoid `any`.
