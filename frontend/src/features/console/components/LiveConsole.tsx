"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Radio,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/core/api/apiError";
import type { AppPublicInfo } from "@/features/apps";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import { useLiveConsole } from "../hooks/useLiveConsole";
import {
  publishEventFormSchema,
  subscribeChannelSchema,
} from "../services/console.schema";
import { consoleService } from "../services/console.service";

interface LiveConsoleProps {
  app: AppPublicInfo;
}

export function LiveConsole({ app }: LiveConsoleProps) {
  const { copiedKey, copy } = useCopyToClipboard();
  const {
    connectionState,
    socketId,
    subscribedChannels,
    events,
    wsError,
    subscribeChannel,
    unsubscribeChannel,
    clearEvents,
    reconnect,
  } = useLiveConsole(app.appKey, app.isActive);

  // Subscribe form state
  const [channelInput, setChannelInput] = useState("chat-room-1");
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  // Publish test event state
  const [appSecret, setAppSecret] = useState("");
  const [publishChannel, setPublishChannel] = useState("chat-room-1");
  const [publishEventName, setPublishEventName] = useState("new-message");
  const [dataJson, setDataJson] = useState('{\n  "text": "Hello realtime!"\n}');
  const [excludeSelf, setExcludeSelf] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  function handleSubscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubscribeError(null);

    const parsed = subscribeChannelSchema.safeParse({ channel: channelInput });
    if (!parsed.success) {
      setSubscribeError(
        parsed.error.flatten().fieldErrors.channel?.[0] ?? "Invalid channel",
      );
      return;
    }

    subscribeChannel(parsed.data.channel);
    setPublishChannel(parsed.data.channel);
    setChannelInput("");
  }

  async function handlePublish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);

    const parsed = publishEventFormSchema.safeParse({
      appSecret,
      channel: publishChannel,
      event: publishEventName,
      dataJson,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setPublishError(
        flat.appSecret?.[0] ??
          flat.channel?.[0] ??
          flat.event?.[0] ??
          flat.dataJson?.[0] ??
          "Invalid input",
      );
      return;
    }

    let parsedData: unknown;
    try {
      parsedData = JSON.parse(parsed.data.dataJson);
    } catch {
      setPublishError("Payload must be valid JSON");
      return;
    }

    setIsPublishing(true);
    try {
      const res = await consoleService.publishEvent(app.appKey, {
        appSecret: parsed.data.appSecret,
        channel: parsed.data.channel,
        event: parsed.data.event,
        data: parsedData,
        ...(excludeSelf && socketId ? { excludeSocketId: socketId } : {}),
      });
      setPublishSuccess(
        `Delivered "${res.event}" on "${res.channel}" to ${res.delivered} subscriber${res.delivered === 1 ? "" : "s"}.`,
      );
    } catch (err) {
      setPublishError(
        err instanceof ApiError ? err.message : "Failed to publish event",
      );
    } finally {
      setIsPublishing(false);
    }
  }

  const stateDotClass =
    connectionState === "connected"
      ? "bg-emerald-500"
      : connectionState === "connecting" || connectionState === "reconnecting"
        ? "bg-amber-500"
        : "bg-[#E14434]";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Link
            href="/apps"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {app.name}
            </h1>
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium">
              <span
                className={
                  app.isActive
                    ? "h-2 w-2 rounded-full bg-[#5C8EA8]"
                    : "h-2 w-2 rounded-full bg-[#E14434]"
                }
              />
              {app.isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => void copy(app.appKey, "appKey")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-3 py-1 font-mono text-xs hover:text-foreground transition-colors"
            >
              <span>{app.appKey}</span>
              {copiedKey === "appKey" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            {socketId ? (
              <span className="font-mono text-xs">socketId: {socketId}</span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium capitalize">
            <span className={`h-2 w-2 rounded-full ${stateDotClass}`} />
            {connectionState}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!app.isActive}
            onClick={reconnect}
            className="h-9 rounded-full px-4 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Reconnect
          </Button>
        </div>
      </div>

      {!app.isActive ? (
        <div className="rounded-lg border border-[#E14434]/40 bg-[#E14434]/10 px-4 py-3 text-xs font-medium">
          This project is currently inactive. Activate it from the Project
          Registry to open a WebSocket connection or publish events.
        </div>
      ) : null}

      {wsError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {wsError}
        </div>
      ) : null}

      {/* Main 2-Column Console */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Channel Subscriptions + Live Feed */}
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold tracking-tight">
              Channel Subscriptions
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Subscribe to public channels (e.g.{" "}
              <span className="font-mono">chat-room-1</span>) to inspect live
              incoming frames.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-4 flex flex-wrap gap-2"
              noValidate
            >
              <Input
                type="text"
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                placeholder="Channel name..."
                disabled={!app.isActive}
                className="h-10 flex-1 rounded-full bg-background px-4 text-sm"
              />
              <Button
                type="submit"
                disabled={!app.isActive}
                className="h-10 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
              >
                <Radio className="mr-1.5 h-3.5 w-3.5" />
                Subscribe
              </Button>
            </form>

            {subscribeError ? (
              <p className="mt-2 text-xs text-destructive">{subscribeError}</p>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              {subscribedChannels.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  No active channel subscriptions.
                </span>
              ) : (
                subscribedChannels.map((ch) => (
                  <span
                    key={ch}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 font-mono text-xs"
                  >
                    <span>{ch}</span>
                    <button
                      type="button"
                      onClick={() => unsubscribeChannel(ch)}
                      aria-label={`Unsubscribe from ${ch}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold tracking-tight">
                  Live Event Stream
                </h2>
                <p className="text-xs text-muted-foreground">
                  {events.length} frame{events.length === 1 ? "" : "s"} received
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearEvents}
                disabled={events.length === 0}
                className="h-8 rounded-full px-3 text-xs"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Clear
              </Button>
            </div>

            <div className="max-h-[420px] divide-y divide-border overflow-y-auto">
              {events.length === 0 ? (
                <div className="px-5 py-12 text-center text-xs text-muted-foreground">
                  Subscribe to a channel and send a test event to see frames
                  appear here in real time.
                </div>
              ) : (
                events.map((item) => (
                  <div key={item.id} className="space-y-2 px-5 py-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="rounded-full bg-[#5C8EA8]/15 px-2.5 py-0.5 text-[#5C8EA8] font-medium">
                          {item.channel}
                        </span>
                        <span className="font-semibold text-foreground">
                          {item.event}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {new Date(item.receivedAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs">
                      {JSON.stringify(item.data, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right: Send Test Event Form */}
        <section className="rounded-xl border border-border bg-card p-5 self-start">
          <h2 className="text-sm font-semibold tracking-tight">
            Send Test Event
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Triggers <span className="font-mono">POST /api/v1/events</span>{" "}
            using your <span className="font-mono">appKey</span> and{" "}
            <span className="font-mono">appSecret</span>.
          </p>

          <form onSubmit={handlePublish} className="mt-5 space-y-4" noValidate>
            {publishError ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {publishError}
              </div>
            ) : null}

            {publishSuccess ? (
              <div
                role="status"
                className="rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
              >
                {publishSuccess}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label
                htmlFor="console-secret"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                App Secret
              </Label>
              <Input
                id="console-secret"
                type="password"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder="sk_..."
                disabled={!app.isActive || isPublishing}
                className="h-10 rounded-lg bg-background font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="console-channel"
                  className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
                >
                  Channel
                </Label>
                <Input
                  id="console-channel"
                  type="text"
                  value={publishChannel}
                  onChange={(e) => setPublishChannel(e.target.value)}
                  disabled={!app.isActive || isPublishing}
                  className="h-10 rounded-lg bg-background font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="console-event"
                  className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
                >
                  Event
                </Label>
                <Input
                  id="console-event"
                  type="text"
                  value={publishEventName}
                  onChange={(e) => setPublishEventName(e.target.value)}
                  disabled={!app.isActive || isPublishing}
                  className="h-10 rounded-lg bg-background font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="console-data"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                JSON Payload
              </Label>
              <textarea
                id="console-data"
                rows={5}
                value={dataJson}
                onChange={(e) => setDataJson(e.target.value)}
                disabled={!app.isActive || isPublishing}
                className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={excludeSelf}
                onChange={(e) => setExcludeSelf(e.target.checked)}
                disabled={!socketId || isPublishing}
                className="rounded border-border"
              />
              <span>Exclude this console&apos;s socketId</span>
            </label>

            <Button
              type="submit"
              disabled={!app.isActive || isPublishing}
              className="h-10 w-full rounded-full bg-foreground text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Publish Event
                </>
              )}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
