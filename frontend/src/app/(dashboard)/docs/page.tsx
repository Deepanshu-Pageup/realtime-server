"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/core/auth/authContext";
import { env } from "@/core/config/env";
import { DashboardShell } from "@/shared/components/DashboardShell";
import { DashboardSkeleton } from "@/shared/components/DashboardSkeleton";

const SDK_SNIPPET = `import { RealtimeClient } from "./websocket";

const client = new RealtimeClient("${env.wsUrl}", "pk_your_app_key");
const channel = client.subscribe("chat-room-1");

channel.bind("new-message", (data) => {
  console.log("Event received:", data);
});`;

const HTTP_SNIPPET = `curl -X POST ${env.apiUrl}/events \\
  -H "Content-Type: application/json" \\
  -H "x-app-key: pk_your_app_key" \\
  -H "x-app-secret: sk_your_app_secret" \\
  -d '{
    "channel": "chat-room-1",
    "event": "new-message",
    "data": { "text": "Hello!" }
  }'`;

export default function DocsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <DashboardSkeleton />;
  }

  const swaggerUrl = env.apiUrl.replace(/\/api\/v\d+$/, "/docs");

  return (
    <DashboardShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Developer Docs
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Connect frontends with <span className="font-mono">sdk/websocket.ts</span>{" "}
              and trigger events from any backend.
            </p>
          </div>
          <a
            href={swaggerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90 transition-colors self-start"
          >
            Swagger API Docs
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold tracking-tight">
              1. Connect Client SDK
            </h2>
            <p className="text-xs text-muted-foreground">
              Drop <span className="font-mono">sdk/websocket.ts</span> into your
              frontend and subscribe to public or{" "}
              <span className="font-mono">private-*</span> channels.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs">
              {SDK_SNIPPET}
            </pre>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold tracking-tight">
              2. Publish Events via HTTP
            </h2>
            <p className="text-xs text-muted-foreground">
              Authenticate with <span className="font-mono">x-app-key</span> and{" "}
              <span className="font-mono">x-app-secret</span> to fan out events
              to subscribed sockets.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs">
              {HTTP_SNIPPET}
            </pre>
          </section>
        </div>

        <section className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-sm font-semibold tracking-tight">
            3. Wire Protocol Frames
          </h2>
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="font-medium uppercase tracking-wider text-muted-foreground">
                Client → Server
              </p>
              <ul className="space-y-1 font-mono text-muted-foreground">
                <li>{`{ "type": "subscribe", "channel": "...", "auth"?: "..." }`}</li>
                <li>{`{ "type": "unsubscribe", "channel": "..." }`}</li>
                <li>{`{ "type": "ping" }`}</li>
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="font-medium uppercase tracking-wider text-muted-foreground">
                Server → Client
              </p>
              <ul className="space-y-1 font-mono text-muted-foreground">
                <li>{`{ "type": "connection_established", "data": { "socketId" } }`}</li>
                <li>{`{ "type": "subscription_succeeded", "channel": "..." }`}</li>
                <li>{`{ "type": "event", "channel": "...", "event": "...", "data": ... }`}</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
