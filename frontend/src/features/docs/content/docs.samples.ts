import type { CodeSample } from "../types/docs.types";

export const PACKAGE_NAME = "@realtime-server/realtime-client";

export const INSTALL_SAMPLES: CodeSample[] = [
  { id: "npm", label: "npm", code: `npm install ${PACKAGE_NAME}` },
  { id: "pnpm", label: "pnpm", code: `pnpm add ${PACKAGE_NAME}` },
  { id: "yarn", label: "Yarn", code: `yarn add ${PACKAGE_NAME}` },
  { id: "bun", label: "Bun", code: `bun add ${PACKAGE_NAME}` },
];

export interface DocsUrls {
  wsUrl: string;
  apiUrl: string;
}

export function envSamples({ wsUrl }: DocsUrls): CodeSample[] {
  return [
    {
      id: "next",
      label: "Next.js",
      filename: ".env.local",
      code: `NEXT_PUBLIC_REALTIME_URL="${wsUrl}"
NEXT_PUBLIC_REALTIME_KEY="pk_your_app_key"`,
    },
    {
      id: "vite",
      label: "Vite",
      filename: ".env.local",
      code: `VITE_REALTIME_URL="${wsUrl}"
VITE_REALTIME_KEY="pk_your_app_key"`,
    },
  ];
}

export function backendEnvSample({ apiUrl }: DocsUrls): string {
  return `REALTIME_API_URL="${apiUrl}"
REALTIME_APP_KEY="pk_your_app_key"
REALTIME_APP_SECRET="sk_your_app_secret"`;
}

export function quickStartSample({ wsUrl }: DocsUrls): string {
  return `import { RealtimeClient } from "${PACKAGE_NAME}";

const client = new RealtimeClient("${wsUrl}", "pk_your_app_key");

client.subscribe("chat-room-1").bind("new-message", (data) => {
  console.log("Received:", data);
});`;
}

export const REACT_PROVIDER_SAMPLE = `"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RealtimeClient } from "${PACKAGE_NAME}";

const RealtimeContext = createContext<RealtimeClient | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<RealtimeClient | null>(null);

  useEffect(() => {
    const instance = new RealtimeClient(
      process.env.NEXT_PUBLIC_REALTIME_URL!,
      process.env.NEXT_PUBLIC_REALTIME_KEY!,
      { authEndpoint: "/api/realtime/auth" }, // only for private-* channels
    );
    setClient(instance);

    return () => instance.disconnect();
  }, []);

  return (
    <RealtimeContext.Provider value={client}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useChannelEvent<T>(
  channel: string,
  event: string,
  onEvent: (data: T) => void,
) {
  const client = useContext(RealtimeContext);
  const handler = useRef(onEvent);

  useEffect(() => {
    handler.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!client) return;
    return client
      .subscribe(channel)
      .bind<T>(event, (data) => handler.current(data));
  }, [client, channel, event]);
}`;

export const REACT_USAGE_SAMPLE = `"use client";

import { useState } from "react";
import { useChannelEvent } from "@/lib/realtime";

interface Message {
  id: string;
  text: string;
}

export function ChatRoom() {
  const [messages, setMessages] = useState<Message[]>([]);

  useChannelEvent<Message>("chat-room-1", "new-message", (message) => {
    setMessages((current) => [...current, message]);
  });

  return (
    <ul>
      {messages.map((message) => (
        <li key={message.id}>{message.text}</li>
      ))}
    </ul>
  );
}`;

export const VUE_SAMPLE = `<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { RealtimeClient } from "${PACKAGE_NAME}";

interface Message {
  id: string;
  text: string;
}

const messages = ref<Message[]>([]);
let client: RealtimeClient | undefined;

onMounted(() => {
  client = new RealtimeClient(
    import.meta.env.VITE_REALTIME_URL,
    import.meta.env.VITE_REALTIME_KEY,
  );
  client
    .subscribe("chat-room-1")
    .bind<Message>("new-message", (message) => messages.value.push(message));
});

onUnmounted(() => client?.disconnect());
</script>

<template>
  <ul>
    <li v-for="message in messages" :key="message.id">{{ message.text }}</li>
  </ul>
</template>`;

export const TYPESCRIPT_SAMPLE = `import { RealtimeClient } from "${PACKAGE_NAME}";

interface Message {
  id: string;
  text: string;
}

const client = new RealtimeClient(
  import.meta.env.VITE_REALTIME_URL,
  import.meta.env.VITE_REALTIME_KEY,
);

const channel = client.subscribe("chat-room-1");

const unbind = channel.bind<Message>("new-message", (message) => {
  console.log(message.text);
});

// When you no longer need it:
export function stop() {
  unbind(); // stop this callback
  channel.unsubscribe(); // leave the channel
  client.disconnect(); // close the connection
}`;

export const CONNECT_SAMPLES: CodeSample[] = [
  {
    id: "react",
    label: "React / Next.js",
    filename: "lib/realtime.tsx",
    code: REACT_PROVIDER_SAMPLE,
  },
  { id: "vue", label: "Vue", filename: "ChatRoom.vue", code: VUE_SAMPLE },
  {
    id: "typescript",
    label: "TypeScript",
    filename: "realtime.ts",
    code: TYPESCRIPT_SAMPLE,
  },
];

export const NODE_PUBLISH_SAMPLE = `export async function publishEvent(
  channel: string,
  event: string,
  data: unknown,
  excludeSocketId?: string,
): Promise<number> {
  const response = await fetch(\`\${process.env.REALTIME_API_URL}/events\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-app-key": process.env.REALTIME_APP_KEY!,
      "x-app-secret": process.env.REALTIME_APP_SECRET!,
    },
    body: JSON.stringify({ channel, event, data, excludeSocketId }),
  });

  if (!response.ok) {
    throw new Error(\`Publish failed: \${response.status} \${await response.text()}\`);
  }

  const result = (await response.json()) as { delivered: number };
  return result.delivered;
}`;

export function publishSamples({ apiUrl }: DocsUrls): CodeSample[] {
  return [
    {
      id: "curl",
      label: "cURL",
      code: `curl -X POST ${apiUrl}/events \\
  -H "Content-Type: application/json" \\
  -H "x-app-key: pk_your_app_key" \\
  -H "x-app-secret: sk_your_app_secret" \\
  -d '{
    "channel": "chat-room-1",
    "event": "new-message",
    "data": { "id": "1", "text": "Hello!" }
  }'`,
    },
    {
      id: "node",
      label: "Node.js",
      filename: "publishEvent.ts",
      code: NODE_PUBLISH_SAMPLE,
    },
    {
      id: "python",
      label: "Python",
      filename: "publish_event.py",
      code: `import os
import requests

response = requests.post(
    f"{os.environ['REALTIME_API_URL']}/events",
    headers={
        "x-app-key": os.environ["REALTIME_APP_KEY"],
        "x-app-secret": os.environ["REALTIME_APP_SECRET"],
    },
    json={
        "channel": "chat-room-1",
        "event": "new-message",
        "data": {"id": "1", "text": "Hello!"},
    },
    timeout=5,
)
response.raise_for_status()
print(response.json()["delivered"])`,
    },
    {
      id: "php",
      label: "PHP",
      filename: "publish_event.php",
      code: `<?php

$request = curl_init(getenv('REALTIME_API_URL') . '/events');
curl_setopt_array($request, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 5,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'x-app-key: ' . getenv('REALTIME_APP_KEY'),
        'x-app-secret: ' . getenv('REALTIME_APP_SECRET'),
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'channel' => 'chat-room-1',
        'event' => 'new-message',
        'data' => ['id' => '1', 'text' => 'Hello!'],
    ]),
]);

$body = curl_exec($request);
$status = curl_getinfo($request, CURLINFO_HTTP_CODE);

if ($status !== 200) {
    throw new RuntimeException("Publish failed: $status $body");
}`,
    },
  ];
}

export const PUBLISH_RESPONSE_SAMPLE = `{
  "ok": true,
  "channel": "chat-room-1",
  "event": "new-message",
  "delivered": 3
}`;

export const NEXT_AUTH_SAMPLE = `import { createHmac } from "node:crypto";

// Return the signed-in user's id, or null. Replace this with your own login
// check. Until then it acts as user "42" on your machine and nobody in production.
async function getUserId(request: Request): Promise<string | null> {
  return process.env.NODE_ENV === "production" ? null : "42";
}

export async function POST(request: Request) {
  const { socketId, channel } = await request.json();
  const userId = await getUserId(request);

  // The rule for who may join: users get their own channel and no other.
  if (!userId || channel !== \`private-user-\${userId}\`) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const auth = createHmac("sha256", process.env.REALTIME_APP_SECRET!)
    .update(\`\${socketId}:\${channel}\`)
    .digest("hex");

  return Response.json({ auth });
}`;

export const EXPRESS_AUTH_SAMPLE = `import { createHmac } from "node:crypto";
import express, { type Request } from "express";

export const realtimeRouter = express.Router(); // add with app.use(realtimeRouter)

// Return the signed-in user's id, or null. Replace this with your own login
// check. Until then it acts as user "42", except when NODE_ENV is "production".
function getUserId(request: Request): string | null {
  return process.env.NODE_ENV === "production" ? null : "42";
}

realtimeRouter.post("/api/realtime/auth", express.json(), (req, res) => {
  const { socketId, channel } = req.body;
  const userId = getUserId(req);

  // The rule for who may join: users get their own channel and no other.
  if (!userId || channel !== \`private-user-\${userId}\`) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const auth = createHmac("sha256", process.env.REALTIME_APP_SECRET!)
    .update(\`\${socketId}:\${channel}\`)
    .digest("hex");

  res.json({ auth });
});`;

export const AUTH_SAMPLES: CodeSample[] = [
  {
    id: "next",
    label: "Next.js",
    filename: "app/api/realtime/auth/route.ts",
    code: NEXT_AUTH_SAMPLE,
  },
  {
    id: "express",
    label: "Express",
    filename: "realtime.routes.ts",
    code: EXPRESS_AUTH_SAMPLE,
  },
];

export function privateSubscribeSample({ wsUrl }: DocsUrls): string {
  return `import { RealtimeClient } from "${PACKAGE_NAME}";

const client = new RealtimeClient("${wsUrl}", "pk_your_app_key", {
  authEndpoint: "/api/realtime/auth", // the endpoint from step 2
});

client.onSubscriptionError((channel, error) => {
  console.error(channel, error);
});

client.subscribe("private-user-42").bind("order-updated", (order) => {
  console.log("Only user 42 sees this:", order);
});`;
}

export function privatePublishSample({ apiUrl }: DocsUrls): string {
  return `curl -X POST ${apiUrl}/events \\
  -H "Content-Type: application/json" \\
  -H "x-app-key: pk_your_app_key" \\
  -H "x-app-secret: sk_your_app_secret" \\
  -d '{"channel":"private-user-42","event":"order-updated","data":{"orderId":7}}'`;
}

export const CONNECTION_SAMPLE = `import type { RealtimeClient } from "${PACKAGE_NAME}";

export function watchConnection(
  client: RealtimeClient,
  refetch: () => void,
  setOnline: (online: boolean) => void,
) {
  let connectedBefore = false;

  return client.onStateChange((state) => {
    setOnline(state === "connected");

    if (state === "connected") {
      // Events sent while offline are not replayed, so load fresh data.
      if (connectedBefore) refetch();
      connectedBefore = true;
    }
  });
}`;

export const NGINX_SAMPLE = `server {
  listen 443 ssl;
  server_name realtime.example.com;

  ssl_certificate     /etc/ssl/realtime.example.com.pem;
  ssl_certificate_key /etc/ssl/realtime.example.com.key;

  location /ws {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 120s;
  }

  location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
  }
}`;

export const MIGRATION_SAMPLE = `- import { RealtimeClient } from "./websocket";
+ import { RealtimeClient } from "${PACKAGE_NAME}";`;

export const CLIENT_FRAMES_SAMPLE = `{ "type": "subscribe", "channel": "chat-room-1" }
{ "type": "subscribe", "channel": "private-user-42", "auth": "<signature>" }
{ "type": "unsubscribe", "channel": "chat-room-1" }
{ "type": "ping" }`;

export const SERVER_FRAMES_SAMPLE = `{ "type": "connection_established", "data": { "socketId": "<uuid>" } }
{ "type": "subscription_succeeded", "channel": "chat-room-1" }
{ "type": "subscription_error", "channel": "private-user-42", "error": "Unauthorized" }
{ "type": "event", "channel": "chat-room-1", "event": "new-message", "data": {} }
{ "type": "pong" }`;
