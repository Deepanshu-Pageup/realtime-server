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

Anyone with your app key can join a public channel. For anything meant for specific users, use a channel name that starts with `private-` and set `authEndpoint`:

```ts
const client = new RealtimeClient("wss://your-server/ws", "pk_your_app_key", {
  authEndpoint: "/api/realtime/auth",
});

client.onSubscriptionError((channel, error) => console.error(channel, error));
client.subscribe("private-user-42").bind("order-updated", console.log);
```

The client sends `{ socketId, channel }` to that endpoint in a `POST` request. Your backend checks that the signed-in user may join the channel, then returns `{ auth }`:

```ts
import { createHmac } from "node:crypto";

const auth = createHmac("sha256", process.env.REALTIME_APP_SECRET!)
  .update(`${socketId}:${channel}`)
  .digest("hex");
```

Always check the user before signing. An endpoint that signs every request makes your private channels public.

Cookies are sent only when the endpoint is on the same origin as your page. For another origin, pass a token in `authHeaders`.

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
