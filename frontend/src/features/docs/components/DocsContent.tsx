"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { env } from "@/core/config/env";
import {
  AUTH_SAMPLES,
  CLIENT_FRAMES_SAMPLE,
  CONNECTION_SAMPLE,
  CONNECT_SAMPLES,
  INSTALL_SAMPLES,
  MIGRATION_SAMPLE,
  NGINX_SAMPLE,
  PACKAGE_NAME,
  PUBLISH_RESPONSE_SAMPLE,
  REACT_USAGE_SAMPLE,
  SERVER_FRAMES_SAMPLE,
  backendEnvSample,
  envSamples,
  privatePublishSample,
  privateSubscribeSample,
  publishSamples,
  quickStartSample,
} from "../content/docs.samples";
import { CodeBlock } from "./CodeBlock";
import { CodeTabs } from "./CodeTabs";
import { DocsNav } from "./DocsNav";
import {
  DocsHeading,
  DocsList,
  DocsNote,
  DocsSection,
  DocsTable,
  DocsText,
  InlineCode as C,
} from "./DocsPrimitives";

const API_REFERENCE_URL = env.apiUrl.replace(/\/api\/v\d+\/?$/, "/docs");
const LINK_CLASS = "font-medium underline underline-offset-4";

export function DocsContent() {
  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Developer docs
          </h1>
          <p className="mt-2 max-w-[60ch] text-[15px] leading-7 text-muted-foreground">
            Install the client package, receive live events in any frontend, and
            publish them from your backend.
          </p>
        </div>
        <a
          href={API_REFERENCE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-full bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
        >
          HTTP API reference
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
        <DocsNav />

        <div className="min-w-0 space-y-12">
          <DocsSection id="overview" title="How it works">
            <DocsText>
              Your frontend keeps one WebSocket connection open and subscribes to
              named channels. Your backend sends an event to a channel over HTTP,
              and every subscribed browser receives it.
            </DocsText>
            <DocsTable
              columns={["Credential", "Where it goes", "What it does"]}
              rows={[
                [
                  <C key="k">pk_…</C>,
                  "Frontend and backend",
                  "Identifies your project. It is safe to expose in a browser.",
                ],
                [
                  <C key="s">sk_…</C>,
                  "Backend only",
                  "Publishes events and signs private channels. Never put it in frontend code.",
                ],
              ]}
            />
          </DocsSection>

          <DocsSection id="quick-start" title="Quick start">
            <DocsList ordered>
              <li>
                Open{" "}
                <Link href="/apps" className={LINK_CLASS}>
                  Projects
                </Link>
                , create a project, and copy its app key and app secret.
              </li>
              <li>Install the client in your frontend project:</li>
            </DocsList>
            <CodeBlock code={`npm install ${PACKAGE_NAME}`} />
            <DocsText>3. Connect and listen for an event in the browser:</DocsText>
            <CodeBlock code={quickStartSample(env)} />
            <DocsText>
              4. Open your project&apos;s <strong>Console</strong> from the
              Projects page and send a <C>new-message</C> event to{" "}
              <C>chat-room-1</C>. It appears in your browser&apos;s developer
              console.
            </DocsText>
          </DocsSection>

          <DocsSection id="installation" title="Installation">
            <DocsText>
              The package has no dependencies, includes TypeScript types, and works
              with any bundler that supports ES modules, such as Next.js or Vite.
            </DocsText>
            <CodeTabs label="Package manager" samples={INSTALL_SAMPLES} />
            <DocsHeading>Frontend environment variables</DocsHeading>
            <CodeTabs label="Frontend framework" samples={envSamples(env)} />
            <DocsHeading>Backend environment variables</DocsHeading>
            <DocsText>
              You need these to publish events or use private channels. Don&apos;t
              give the secret a public prefix such as <C>NEXT_PUBLIC_</C> or{" "}
              <C>VITE_</C>.
            </DocsText>
            <CodeBlock filename=".env" code={backendEnvSample(env)} />
          </DocsSection>

          <DocsSection id="connect" title="Connect a frontend">
            <DocsText>
              Create one client for the whole app and share it. It connects as soon
              as it is created, so create it only in the browser.
            </DocsText>
            <CodeTabs label="Framework" samples={CONNECT_SAMPLES} />
            <DocsHeading>Use the React hook</DocsHeading>
            <DocsText>
              Wrap your app in <C>RealtimeProvider</C>, for example in the root
              layout, then listen from any client component:
            </DocsText>
            <CodeBlock filename="ChatRoom.tsx" code={REACT_USAGE_SAMPLE} />
            <DocsNote title="Unbind or unsubscribe?">
              The function returned by <C>bind()</C> removes one callback.{" "}
              <C>unsubscribe()</C> leaves the channel for the whole client, so
              other components listening to that channel stop receiving events
              too.
            </DocsNote>
          </DocsSection>

          <DocsSection id="publish" title="Publish events">
            <DocsText>
              Send a <C>POST</C> request to <C>/events</C> from your backend. This
              request uses the app secret, so never send it from a browser.
            </DocsText>
            <CodeTabs label="Backend language" samples={publishSamples(env)} />
            <DocsHeading>Request body</DocsHeading>
            <DocsTable
              columns={["Field", "Required", "Rules"]}
              rows={[
                [
                  <C key="f">channel</C>,
                  "Yes",
                  <>
                    1–100 characters: letters, numbers and <C>_ - = @ , . ;</C>
                  </>,
                ],
                [
                  <C key="f">event</C>,
                  "Yes",
                  <>
                    1–100 characters: letters, numbers and <C>_ - . :</C>
                  </>,
                ],
                [
                  <C key="f">data</C>,
                  "Yes",
                  "Any JSON value. The whole request can be up to 1 MB.",
                ],
                [
                  <C key="f">excludeSocketId</C>,
                  "No",
                  <>
                    Skips one connection, usually the sender&apos;s. Get the value
                    from <C>client.getSocketId()</C>.
                  </>,
                ],
              ]}
            />
            <DocsHeading>Response</DocsHeading>
            <CodeBlock code={PUBLISH_RESPONSE_SAMPLE} />
            <DocsText>
              <C>delivered</C> is the number of connections the event was sent to.
              Zero means nobody was subscribed. It is not an error, and the event is
              not stored for later.
            </DocsText>
            <DocsHeading>Errors</DocsHeading>
            <DocsText>
              Errors return <C>{`{ ok: false, error: { code, message } }`}</C>.
            </DocsText>
            <DocsTable
              columns={["Status", "Code", "Cause"]}
              rows={[
                ["400", <C key="c">INVALID_CHANNEL</C>, "The channel name is missing or breaks the rules above."],
                ["400", <C key="c">INVALID_EVENT</C>, "The event name is missing or breaks the rules above."],
                ["400", <C key="c">INVALID_DATA</C>, "The data field is missing."],
                ["400", <C key="c">INVALID_SOCKET_ID</C>, "excludeSocketId is empty or is not a string."],
                ["400", <C key="c">INVALID_JSON</C>, "The request body is not valid JSON."],
                ["401", <C key="c">MISSING_CREDENTIALS</C>, "The x-app-key or x-app-secret header is missing."],
                ["401", <C key="c">INVALID_CREDENTIALS</C>, "The key and secret don't match an existing project."],
                ["403", <C key="c">APP_DISABLED</C>, "The project is disabled in the dashboard."],
                ["500", <C key="c">INTERNAL_ERROR</C>, "The request is larger than 1 MB, or the server failed."],
              ]}
            />
          </DocsSection>

          <DocsSection id="private-channels" title="Private channels">
            <DocsText>
              You don&apos;t create a channel anywhere, not in the dashboard and
              not with an API call. A channel exists as soon as someone
              subscribes to its name. To make it private, start the name with{" "}
              <C>private-</C>, for example <C>private-user-42</C>.
            </DocsText>
            <DocsTable
              columns={["Channel name", "Who can listen", "What you need"]}
              rows={[
                [<C key="c">chat-room-1</C>, "Anyone with your app key", "Nothing extra"],
                [<C key="c">private-user-42</C>, "Only people your backend approves", "One endpoint in your backend"],
              ]}
            />
            <DocsText>
              That endpoint is the only thing you have to add. When the browser
              subscribes, the client asks it &quot;may this user join?&quot;. If
              the answer is yes, your backend signs the request with your app
              secret, and the realtime server lets the user in. The client makes
              the request for you.
            </DocsText>
            <DocsText>
              Want to see it first? On your project page, switch Channel
              Subscriptions to <strong>Private</strong> and subscribe. No code
              needed.
            </DocsText>

            <DocsHeading>Step 1. Give your backend the app secret</DocsHeading>
            <CodeBlock filename=".env (.env.local in Next.js)" code={backendEnvSample(env)} />

            <DocsHeading>Step 2. Add the endpoint to your backend</DocsHeading>
            <DocsText>Copy this file as it is. It runs on your machine without any login code.</DocsText>
            <CodeTabs label="Backend framework" samples={AUTH_SAMPLES} />

            <DocsHeading>Step 3. Subscribe in the browser</DocsHeading>
            <CodeBlock code={privateSubscribeSample(env)} />
            <DocsText>
              If your app already has a client, don&apos;t create a second one:
              add <C>authEndpoint</C> to it. Public channels keep working.
            </DocsText>

            <DocsHeading>Step 4. Send an event to the channel</DocsHeading>
            <CodeBlock code={privatePublishSample(env)} />
            <DocsText>
              The browser console shows the order. In your app, send this request
              from your backend whenever the order changes.
            </DocsText>

            <DocsNote title="Before going live">
              Replace <C>getUserId</C> with your real login check, and use the
              signed-in user&apos;s id instead of <C>42</C> in the browser. Never
              sign a channel without checking who is asking, or anyone can join
              it.
            </DocsNote>

            <DocsHeading>If it doesn&apos;t work</DocsHeading>
            <DocsTable
              columns={["Error in the console", "Fix"]}
              rows={[
                ["authEndpoint is required", "Add authEndpoint to the client (step 3)."],
                ["Channel auth failed with HTTP 404", "The URL in authEndpoint doesn't match your endpoint. Check the file location (step 2)."],
                ["Channel auth failed with HTTP 403", "Your endpoint refused. The channel must match the user: user 42 can only join private-user-42."],
                ["Channel auth failed with HTTP 500", "Usually REALTIME_APP_SECRET is missing. Add it and restart your backend."],
                ["Unauthorized", "The secret belongs to a different project than the app key."],
              ]}
            />
            <DocsText>
              If your backend is on a different origin from your page, use its
              full URL in <C>authEndpoint</C>, allow your page&apos;s origin with
              CORS, and pass your login token in <C>authHeaders</C>, because
              cookies are not sent there. The headers are fixed when the client
              is created, so create a new client when the token changes.
            </DocsText>
          </DocsSection>

          <DocsSection id="connection" title="Connection and errors">
            <DocsText>
              The client reconnects by itself, waiting longer after each failed
              attempt, up to 30 seconds. It then rejoins every channel.
            </DocsText>
            <DocsTable
              columns={["State", "Meaning"]}
              rows={[
                [<C key="s">idle</C>, "Created with autoConnect: false and not connected yet."],
                [<C key="s">connecting</C>, "Opening the first connection."],
                [<C key="s">connected</C>, "Ready. Events are arriving."],
                [<C key="s">reconnecting</C>, "The connection dropped or was refused, and the client is retrying."],
                [<C key="s">disconnected</C>, "Closed by disconnect(), or dropped with reconnect: false."],
              ]}
            />
            <DocsNote title="Missed events are not replayed">
              Events sent while a browser is offline are lost to that browser. Store
              important data in your own database, and load it again after a
              reconnect.
            </DocsNote>
            <CodeBlock code={CONNECTION_SAMPLE} />
          </DocsSection>

          <DocsSection id="reference" title="SDK reference">
            <DocsHeading>
              new RealtimeClient(url, appKey, options?)
            </DocsHeading>
            <DocsTable
              columns={["Option", "Default", "Description"]}
              rows={[
                [<C key="o">authEndpoint</C>, "None", "URL that signs private-* subscriptions."],
                [<C key="o">authHeaders</C>, "None", "Extra headers for the authEndpoint request."],
                [<C key="o">autoConnect</C>, <C key="d">true</C>, "Connect as soon as the client is created."],
                [<C key="o">reconnect</C>, <C key="d">true</C>, "Reconnect after a dropped connection."],
                [<C key="o">minReconnectDelayMs</C>, <C key="d">1000</C>, "Base delay before the first retry."],
                [<C key="o">maxReconnectDelayMs</C>, <C key="d">30000</C>, "Longest delay between retries."],
                [<C key="o">heartbeatIntervalMs</C>, <C key="d">25000</C>, "How often the client sends a ping."],
              ]}
            />
            <DocsHeading>Client</DocsHeading>
            <DocsTable
              columns={["Method", "Description"]}
              rows={[
                [<C key="m">subscribe(channel)</C>, "Joins a channel and returns it. Calling it again returns the same channel. You can call it before the connection is open."],
                [<C key="m">unsubscribe(channel)</C>, "Leaves a channel and drops its callbacks."],
                [<C key="m">connect()</C>, "Opens the connection. Needed only with autoConnect: false or after disconnect()."],
                [<C key="m">disconnect()</C>, "Closes the connection and stops reconnecting."],
                [<C key="m">getState()</C>, "Returns the current connection state."],
                [<C key="m">getSocketId()</C>, "Returns the connection's ID, or null when not connected. It changes on every reconnect."],
                [<C key="m">onStateChange(fn)</C>, "Runs on every state change. Returns a function that stops it."],
                [<C key="m">onSubscriptionError(fn)</C>, "Runs with (channel, error) when a private channel can't be joined. Returns a function that stops it."],
                [<C key="m">onFrame(fn)</C>, "Runs for every message sent or received, for debugging. Returns a function that stops it."],
              ]}
            />
            <DocsHeading>Channel</DocsHeading>
            <DocsTable
              columns={["Method", "Description"]}
              rows={[
                [<C key="m">{"bind<T>(event, fn)"}</C>, <>Runs a callback for one event. Returns a function that removes it. Use <C>&quot;*&quot;</C> to receive every event as <C>{`{ event, data }`}</C>.</>],
                [<C key="m">unbind(event, fn?)</C>, "Removes one callback, or all callbacks for that event."],
                [<C key="m">unsubscribe()</C>, "Leaves the channel."],
              ]}
            />
            <DocsText>
              The type in <C>{"bind<T>"}</C> only helps your editor. The client
              doesn&apos;t check the data, so validate it if you can&apos;t trust the
              publisher.
            </DocsText>
          </DocsSection>

          <DocsSection id="production" title="Going to production">
            <DocsList>
              <li>
                <strong>Use TLS.</strong> Pages served over <C>https://</C> can only
                connect to a <C>wss://</C> address.
              </li>
              <li>
                <strong>Run one backend instance.</strong> Subscriptions are held in
                memory. With two or more instances, some users would miss events.
              </li>
              <li>
                <strong>Set <C>CORS_ORIGIN</C></strong> to your dashboard&apos;s
                address instead of <C>*</C>. This limits browser calls to the HTTP
                API. It doesn&apos;t restrict WebSocket connections.
              </li>
              <li>
                <strong>Use a separate project per environment,</strong> so test
                events never reach real users.
              </li>
              <li>
                <strong>Keep secrets on the server.</strong> If an app secret leaks,
                rotate it in the dashboard and update your backend.
              </li>
              <li>
                <strong>Allow the server in your content security policy.</strong>{" "}
                Add its <C>wss://</C> address to <C>connect-src</C> if your site has
                one.
              </li>
              <li>
                <strong>Monitor <C>/health</C></strong> on the realtime server. It
                shows that the process is running, but doesn&apos;t check the
                database.
              </li>
            </DocsList>
            <DocsHeading>Nginx example</DocsHeading>
            <DocsText>
              A reverse proxy must pass the WebSocket upgrade headers. Replace the
              domain, certificate paths and port with your own.
            </DocsText>
            <CodeBlock filename="realtime.conf" code={NGINX_SAMPLE} />
          </DocsSection>

          <DocsSection id="troubleshooting" title="Troubleshooting">
            <DocsTable
              columns={["Problem", "What to check"]}
              rows={[
                [
                  <>The state stays on <C>reconnecting</C></>,
                  <>
                    Check the server is running and the URL ends in <C>/ws</C>. Then
                    check the app key and that the project is enabled. The server
                    refuses a wrong key before connecting, and browsers don&apos;t
                    show the reason, so the client keeps retrying.
                  </>,
                ],
                [
                  "Connected, but no events arrive",
                  <>
                    Channel and event names must match exactly, including case. The
                    frontend and backend must use the same project. Check{" "}
                    <C>delivered</C> in the publish response.
                  </>,
                ],
                [
                  "A private channel fails",
                  <>
                    Listen with <C>onSubscriptionError</C>. <C>Unauthorized</C> means
                    the signature is wrong: use this project&apos;s secret and sign
                    exactly <C>socketId:channel</C>. An HTTP status means your own
                    endpoint refused the request.
                  </>,
                ],
                [
                  "Works locally, fails when deployed",
                  <>
                    Use <C>wss://</C>, and check that your proxy passes the upgrade
                    headers. Rebuild the frontend after changing its environment
                    variables.
                  </>,
                ],
                [
                  <><C>WebSocket is not defined</C>, or connections from your Next.js server</>,
                  <>
                    The client was created during server rendering. Create it inside{" "}
                    <C>useEffect</C>.
                  </>,
                ],
                [
                  "The sender sees their own event twice",
                  <>
                    Pass the sender&apos;s <C>getSocketId()</C> to your backend and
                    publish with <C>excludeSocketId</C>.
                  </>,
                ],
              ]}
            />
          </DocsSection>

          <DocsSection id="migration" title="Replace websocket.ts">
            <DocsText>
              If a project has a copied <C>websocket.ts</C>, switch it to the
              package. The class, methods and types have the same names.
            </DocsText>
            <DocsList ordered>
              <li>Check whether anyone changed your copy, and note the changes.</li>
              <li>Install the package.</li>
              <li>Update each import:</li>
            </DocsList>
            <CodeBlock code={MIGRATION_SAMPLE} />
            <DocsText>
              4. Delete the old file, then run your type check and build.
            </DocsText>
          </DocsSection>

          <DocsSection id="protocol" title="Wire protocol">
            <DocsText>
              You need this only to write a client in another language. Connect to{" "}
              <C>/ws?appKey=pk_…</C>, wait for <C>connection_established</C>, then
              send JSON text messages. Answer the server&apos;s WebSocket pings, which
              it sends every 30 seconds. Most libraries do this for you.
            </DocsText>
            <DocsHeading>Client to server</DocsHeading>
            <CodeBlock code={CLIENT_FRAMES_SAMPLE} />
            <DocsHeading>Server to client</DocsHeading>
            <CodeBlock code={SERVER_FRAMES_SAMPLE} />
            <DocsHeading>Refused connections</DocsHeading>
            <DocsText>
              The server refuses a bad connection with an HTTP status before the
              WebSocket opens.
            </DocsText>
            <DocsTable
              columns={["Status", "Cause"]}
              rows={[
                ["400", "The appKey parameter is missing."],
                ["401", "The app key doesn't exist."],
                ["403", "The project is disabled."],
                ["404", "The path is not /ws."],
              ]}
            />
          </DocsSection>
        </div>
      </div>
    </div>
  );
}
