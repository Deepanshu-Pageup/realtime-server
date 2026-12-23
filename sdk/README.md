# @realtime-server/realtime-client

Zero-dependency browser client for the realtime WebSocket server. It handles reconnects, re-subscribing, heartbeats and private-channel authorization.

## Install

```bash
npm install @realtime-server/realtime-client
```

## Usage

```ts
import { RealtimeClient } from "@realtime-server/realtime-client";

const client = new RealtimeClient("wss://your-server/ws", "pk_your_app_key", {
  authEndpoint: "/api/realtime/auth", // only needed for private-* channels
});

const channel = client.subscribe("chat-room-1");

const unbind = channel.bind<{ text: string }>("new-message", (data) => {
  console.log(data.text);
});

// Clean up
unbind();
channel.unsubscribe();
client.disconnect();
```

## React and Next.js

The client connects as soon as it is created, so create it inside `useEffect`:

```tsx
"use client";

useEffect(() => {
  const client = new RealtimeClient("wss://your-server/ws", "pk_your_app_key");
  client.subscribe("chat-room-1").bind("new-message", console.log);

  return () => client.disconnect();
}, []);
```

## Private channels

For channels that start with `private-`, the client sends `{ socketId, channel }` in a `POST` request to `authEndpoint`. Your backend must respond with `{ auth }`, where `auth` is the hex HMAC-SHA256 of `${socketId}:${channel}`, signed with your app secret.

Never put your app secret (`sk_*`) in frontend code.
