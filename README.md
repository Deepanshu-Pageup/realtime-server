# Realtime Server

A self-hosted, multi-tenant, Pusher-like real-time WebSocket platform. Create tenant projects on the Next.js dashboard to receive `appKey` (`pk_*`) and `appSecret` (`sk_*`) credentials, install the zero-dependency `@realtime-server/realtime-client` package in any frontend, and broadcast events via HTTP.

---

## Project Structure

```text
realtime-server/
├── backend/              # Express 5 + ws + Prisma 7 (MySQL) server
├── frontend/             # Next.js (App Router) + Tailwind CSS + shadcn/ui dashboard
├── sdk/                  # Browser client, published as @realtime-server/realtime-client
│   └── websocket.ts      # Client source (zero dependencies)
└── docs/
    ├── ai/               # AI agent onboarding & verification guide
    └── system/           # Architecture (SYSTEM_WORKFLOW.md) & roadmap (ROADMAP.md)
```

---

## Prerequisites

- **Node.js** 20+
- **MySQL** 8+ (with an empty database, e.g. `realtime_db`)

---

## Getting Started (Self-Host Your Own WebSocket Server)

Follow these steps to run your own local/self-hosted WebSocket server and admin dashboard from scratch.

### 0. Clone the Repository

```powershell
git clone <your-repo-url> realtime-server
cd realtime-server
```

### 1. Start the Backend (`backend/`)

```powershell
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example` and configure your MySQL `DATABASE_URL` and a 32+ character `JWT_SECRET`:

```env
NODE_ENV=development
PORT=3001
API_VERSION=v1

DATABASE_URL="mysql://user:password@127.0.0.1:3306/realtime_db"
DB_POOL_LIMIT=10
DB_ACQUIRE_TIMEOUT_MS=10000
DB_IDLE_TIMEOUT_S=300

JWT_SECRET="replace-with-a-long-random-secret-at-least-32-chars"
JWT_EXPIRES_IN_SECONDS=604800

CORS_ORIGIN="*"
```

Run database migrations, optionally seed the default admin account, and start the dev server:

```powershell
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

- **Server:** `http://localhost:3001`
- **WebSocket endpoint:** `ws://localhost:3001/ws?appKey=<APP_KEY>`
- **Swagger UI / OpenAPI:** `http://localhost:3001/docs` (`http://localhost:3001/openapi.json`)
- **Default seeded admin** *(from `npm run prisma:seed`)*: `admin@realtime.local` / `Admin@12345`

---

### 2. Start the Frontend Dashboard (`frontend/`)

In a second terminal:

```powershell
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL="http://localhost:3001/api/v1"
NEXT_PUBLIC_WS_URL="ws://localhost:3001/ws"
```

Start the Next.js dev server:

```powershell
npm run dev
```

Open `http://localhost:3000` in your browser:
1. Sign in with the seeded admin account (or register a new developer account at `/register`).
2. Click **New Project** to create an app and copy its `appId`, `appKey` (`pk_*`), and `appSecret` (`sk_*`).
3. Click **Console** on any project to open `/apps/[id]`, subscribe to a channel, and send test events in real time.

---

## Connect Your Own App to This WebSocket Server

Once the server is running and you've created a project in the dashboard (`http://localhost:3000`), use your `appKey` (`pk_*`) and `appSecret` (`sk_*`) in your own app:

### Install the client

```bash
npm install @realtime-server/realtime-client
```

Then connect from the browser. In React or Next.js, create the client inside `useEffect`:

```ts
import { RealtimeClient } from "@realtime-server/realtime-client";

const client = new RealtimeClient("ws://localhost:3001/ws", "pk_your_app_key", {
  authEndpoint: "/api/realtime/auth", // required only for `private-*` channels
});

const channel = client.subscribe("chat-room-1");

const unbind = channel.bind<{ text: string }>("new-message", (data) => {
  console.log("Received:", data.text);
});

// Later:
unbind();
channel.unsubscribe();
client.disconnect();
```

The [client README](sdk/README.md) has the full API. The dashboard's **Docs** page (`http://localhost:3000/docs`) adds framework examples, private channels, production setup and troubleshooting.

---

## Publishing Events (Consumer Backend → Realtime Server)

Send a `POST` request to `/api/v1/events` with your `x-app-key` and `x-app-secret` headers:

```bash
curl -X POST http://localhost:3001/api/v1/events \
  -H "Content-Type: application/json" \
  -H "x-app-key: pk_your_app_key" \
  -H "x-app-secret: sk_your_app_secret" \
  -d '{
    "channel": "chat-room-1",
    "event": "new-message",
    "data": { "text": "Hello world!" }
  }'
```

Optional: pass `"excludeSocketId": "<uuid>"` in the body to skip the sender's own WebSocket connection.

---

## Private Channels (`private-*`)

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

---

## Useful Scripts

| Directory | Command | Description |
| :--- | :--- | :--- |
| `backend/` | `npm run dev` | Start Express + `ws` dev server with `nodemon` |
| `backend/` | `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `backend/` | `npm run build` | Compile TypeScript to `dist/` |
| `backend/` | `npm run prisma:migrate` | Run Prisma 7 migrations |
| `backend/` | `npm run prisma:seed` | Seed default admin credentials |
| `frontend/` | `npm run dev` | Start Next.js dashboard |
| `frontend/` | `npm run typecheck` | Run TypeScript type checking |
| `frontend/` | `npm run lint` | Run ESLint |
| `frontend/` | `npm run build` | Create production Next.js build |

---

## Documentation

- [Client SDK Guide](sdk/README.md)
- [System Architecture & Wire Protocol](docs/system/SYSTEM_WORKFLOW.md)
- [Implementation Roadmap](docs/system/ROADMAP.md)
- [AI Agent Execution Guide](docs/ai/AGENT_GUIDE.md)
