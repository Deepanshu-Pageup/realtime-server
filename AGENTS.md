# AGENTS.md — Realtime Server

This file provides project-wide instructions for AI coding agents working in `d:\realtime-server`.

## 1. Project Overview

A self-hosted, multi-tenant, Pusher-like real-time WebSocket platform. Developers create projects on a dashboard to obtain `appId`, `appKey` (`pk_*`), and `appSecret` (`sk_*`), and drop a zero-dependency `websocket.ts` client SDK into any frontend to subscribe to public or private channels and receive events triggered via HTTP.

Primary specifications:
- Architecture & Wire Protocol: `docs/system/SYSTEM_WORKFLOW.md`
- Phased Execution Plan: `docs/system/ROADMAP.md`
- Agent Execution Guide: `docs/ai/AGENT_GUIDE.md`
- Workspace Rules: `.agents/rules/`

## 2. Strict Tech Stack

- **Backend:** Node.js, TypeScript (`strict: true`), Express.js (v5)
- **WebSocket Engine:** `ws` (raw WebSockets — **never** use Socket.IO)
- **Database & ORM:** MySQL + Prisma 7 (`@prisma/client` v7 + `@prisma/prisma7` v7, configured via `prisma7.config.ts` and `prisma/schema.prisma`; run CLI commands with `npx prisma7 ...`)
- **Dashboard UI:** Next.js (App Router), TypeScript, Tailwind CSS
- **Client SDK:** Zero-dependency TypeScript (`sdk/websocket.ts`) using native browser `WebSocket`
- **State Management (MVP):** In-memory `Map<string, Set<WebSocket>>` (single-server MVP)

## 3. Non-Negotiable Invariants

1. **Tenant Isolation:** Every in-memory channel key MUST be namespaced as `${appKey}:${channelName}`. Projects must never receive another project's events.
2. **Decoupled Core:** `ChannelManager` (`channelManager.ts`) must have zero dependency on Express, HTTP request/response objects, or `wsServer.ts` internals so it can be swapped for Redis Pub/Sub later.
3. **MVP Scope Guard:** Do **not** introduce Redis, Docker, or horizontal scaling during Phases 1–5.
4. **Private Channels:** Channels prefixed with `private-` require HMAC-SHA256 verification (`HMAC_SHA256(appSecret, "${socketId}:${channel}")`) using `crypto.timingSafeEqual`.
5. **Exact Wire Protocol:** All client/server JSON frames and WebSocket close codes (`4001` missing `appKey`, `4002` invalid/inactive `appKey`) must match `docs/system/SYSTEM_WORKFLOW.md` Section 5.
6. **Memory Leak Prevention:** Run a 30-second `ping`/`pong` heartbeat, terminate unresponsive sockets, and on `close` remove the socket from all subscribed channels and delete empty channel `Set`s.

## 4. Repository Layout & Current State

- `backend/` — Express + `ws` + Prisma 7 backend (`package.json`, `tsconfig.json`, `prisma/schema.prisma`, `prisma7.config.ts`, `.env`, `node_modules/`, and `src/config/`, `src/core/`, `src/http/`, `src/ws/`, `src/server.ts`). Run backend & Prisma commands (`npx prisma7 ...`, `npx tsc --noEmit`) from `backend/`.
- `frontend/` — Next.js App Router admin dashboard (currently placeholder `.gitkeep`).
- `sdk/websocket.ts` — Drop-in browser client SDK (or within `sdk/` as specified in `docs/system/SYSTEM_WORKFLOW.md`).
- `docs/` — System architecture (`docs/system/`) and AI agent guides (`docs/ai/`).

## 5. Working Rules

- Work **one phase at a time** per `docs/system/ROADMAP.md` and verify every acceptance criterion before advancing.
- Respect `tsconfig.json` strictness (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`).
- Define explicit TypeScript interfaces for all WebSocket frames, HTTP request/response payloads, and `ChannelManager` contracts.
- **Git Read-Only Rule:** Agents may only run read-only Git commands (`git status`, `git diff`, `git log`, `git show`, `git branch` listing). Never run write, staging, commit, branch-switching, reset, or remote Git commands unless explicitly commanded by the user (see `.agents/rules/git-safety.md`).
