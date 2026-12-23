# @realtime-server/realtime-client

Browser client for the realtime WebSocket server. It has no dependencies, includes TypeScript types, and handles reconnecting, re-subscribing, heartbeats and private-channel authorization.

- [Install](#install)
- [Quick start](#quick-start)
- [React and Next.js](#react-and-nextjs)
- [Publish an event](#publish-an-event)
- [Private channels](#private-channels)
- [Connection state](#connection-state)
- [API](#api)
- [Troubleshooting](#troubleshooting)

## Install

```bash
npm install @realtime-server/realtime-client
```

You also need a running realtime server and a project created in its dashboard, which gives you two credentials:

| Credential | Where it goes | What it does |
| :--- | :--- | :--- |
| `pk_…` (app key) | Frontend and backend | Identifies your project. Safe to expose in a browser. |
| `sk_…` (app secret) | Backend only | Publishes events and signs private channels. Never put it in frontend code. |

## Quick start

```ts
import { RealtimeClient } from "@realtime-server/realtime-client";

const client = new RealtimeClient("wss://your-server/ws", "pk_your_app_key");
const channel = client.subscribe("chat-room-1");

const unbind = channel.bind<{ text: string }>("new-message", (data) => {
  console.log(data.text);
});

// Clean up
unbind(); // remove this callback
channel.unsubscribe(); // leave the channel
client.disconnect(); // close the connection
```

Use `ws://localhost:3001/ws` for a local server. Pages served over `https://` need a `wss://` address.

## React and Next.js

The client connects as soon as it is created, so create it inside `useEffect`, never at module level:

```tsx
"use client";

import { useEffect, useState } from "react";
import { RealtimeClient } from "@realtime-server/realtime-client";

interface Message {
  id: string;
  text: string;
}

export function ChatRoom() {
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    const client = new RealtimeClient(
      process.env.NEXT_PUBLIC_REALTIME_URL!,
      process.env.NEXT_PUBLIC_REALTIME_KEY!,
    );

    client.subscribe("chat-room-1").bind<Message>("new-message", (message) => {
      setMessages((current) => [...current, message]);
    });

    return () => client.disconnect();
  }, []);

  return (
    <ul>
      {messages.map((message) => (
        <li key={message.id}>{message.text}</li>
      ))}
    </ul>
  );
}
```

If several components need live events, create one client in a context provider and share it.

## Publish an event

Publish from your backend, because the request uses the app secret:

```bash
curl -X POST https://your-server/api/v1/events \
  -H "Content-Type: application/json" \
  -H "x-app-key: pk_your_app_key" \
  -H "x-app-secret: sk_your_app_secret" \
  -d '{ "channel": "chat-room-1", "event": "new-message", "data": { "id": "1", "text": "Hello!" } }'
```

The response includes `delivered`, the number of connections the event was sent to. To skip the sender, add `"excludeSocketId"` with the value of `client.getSocketId()`.

## Private channels

You don't create a channel anywhere. It exists as soon as someone subscribes to its name. To make it private, start the name with `private-`, for example `private-user-42`. The only thing you add is one endpoint in your backend that decides who may join.

**1. Give your backend the app secret** (`.env`, or `.env.local` in Next.js). Never put it in frontend code.

```bash
REALTIME_APP_SECRET="sk_your_app_secret"
```

**2. Add the endpoint.** For Next.js, save this as `app/api/realtime/auth/route.ts`:

```ts
import { createHmac } from "node:crypto";

// Return the signed-in user's id, or null. Replace this with your own login
// check. Until then it acts as user "42" on your machine and nobody in production.
async function getUserId(request: Request): Promise<string | null> {
  return process.env.NODE_ENV === "production" ? null : "42";
}

export async function POST(request: Request) {
  const { socketId, channel } = await request.json();
  const userId = await getUserId(request);

  // The rule for who may join: users get their own channel and no other.
  if (!userId || channel !== `private-user-${userId}`) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const auth = createHmac("sha256", process.env.REALTIME_APP_SECRET!)
    .update(`${socketId}:${channel}`)
    .digest("hex");

  return Response.json({ auth });
}
```

**3. Subscribe in the browser.** If you already have a client, add `authEndpoint` to it.

```ts
import { RealtimeClient } from "@realtime-server/realtime-client";

const client = new RealtimeClient("ws://localhost:3001/ws", "pk_your_app_key", {
  authEndpoint: "/api/realtime/auth", // the endpoint from step 2
});

client.onSubscriptionError((channel, error) => {
  console.error(channel, error);
});

client.subscribe("private-user-42").bind("order-updated", (order) => {
  console.log("Only user 42 sees this:", order);
});
```

**4. Send an event from your backend.** To try it from a terminal:

```bash
curl -X POST http://localhost:3001/api/v1/events \
  -H "Content-Type: application/json" \
  -H "x-app-key: pk_your_app_key" \
  -H "x-app-secret: sk_your_app_secret" \
  -d '{"channel":"private-user-42","event":"order-updated","data":{"orderId":7}}'
```

Before going live, replace `getUserId` with your real login check and use the signed-in user's id instead of `42`. Never sign a channel without checking who is asking.

| Error in the browser console | Fix |
| --- | --- |
| `authEndpoint is required` | Add `authEndpoint` to the client. |
| `Channel auth failed with HTTP 404` | `authEndpoint` doesn't match your endpoint's URL. |
| `Channel auth failed with HTTP 403` | User 42 can only join `private-user-42`. |
| `Channel auth failed with HTTP 500` | Usually `REALTIME_APP_SECRET` is missing. |
| `Unauthorized` | The secret belongs to a different project than the app key. |

If your backend is on a different origin from your page, use its full URL in `authEndpoint`, allow your page's origin with CORS, and pass your login token in `authHeaders`, because cookies are not sent there.

## Connection state

```ts
const stop = client.onStateChange((state) => console.log(state));
```

| State | Meaning |
| :--- | :--- |
| `idle` | Created with `autoConnect: false` and not connected yet |
| `connecting` | Opening the first connection |
| `connected` | Ready |
| `reconnecting` | The connection dropped or was refused, and the client is retrying |
| `disconnected` | Closed by `disconnect()`, or dropped with `reconnect: false` |

Events sent while a browser is offline are not replayed. Load fresh data from your own backend after a reconnect.

## API

### `new RealtimeClient(url, appKey, options?)`

| Option | Default | Description |
| :--- | :--- | :--- |
| `authEndpoint` | none | URL that signs `private-*` subscriptions |
| `authHeaders` | none | Extra headers for the `authEndpoint` request |
| `autoConnect` | `true` | Connect as soon as the client is created |
| `reconnect` | `true` | Reconnect after a dropped connection |
| `minReconnectDelayMs` | `1000` | Base delay before the first retry |
| `maxReconnectDelayMs` | `30000` | Longest delay between retries |
| `heartbeatIntervalMs` | `25000` | How often the client sends a ping |

### Client

| Method | Description |
| :--- | :--- |
| `subscribe(channel)` | Joins a channel and returns it. Can be called before the connection is open. |
| `unsubscribe(channel)` | Leaves a channel and drops its callbacks |
| `connect()` / `disconnect()` | Opens or closes the connection |
| `getState()` | Current connection state |
| `getSocketId()` | Current connection ID, or `null`. Changes on every reconnect. |
| `onStateChange(fn)` | Runs on every state change |
| `onSubscriptionError(fn)` | Runs with `(channel, error)` when a private channel can't be joined |
| `onFrame(fn)` | Runs for every message sent or received, for debugging |

Each `on…` method returns a function that stops it.

### Channel

| Method | Description |
| :--- | :--- |
| `bind(event, fn)` | Runs a callback for one event and returns a function that removes it. Use `"*"` to receive every event as `{ event, data }`. |
| `unbind(event, fn?)` | Removes one callback, or all callbacks for that event |
| `unsubscribe()` | Leaves the channel for the whole client |

## Troubleshooting

- **The state stays on `reconnecting`:** check that the server is running, the URL ends in `/ws`, the app key is correct and the project is enabled. Browsers don't show why a connection was refused.
- **Connected, but no events arrive:** channel and event names must match exactly, and the frontend and backend must use the same project.
- **A private channel fails with `Unauthorized`:** the signature is wrong. Use the same project's secret and sign exactly `socketId:channel`.
- **`WebSocket is not defined`:** the client was created during server rendering. Create it inside `useEffect`.
