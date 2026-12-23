"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Lock,
  Radio,
  RefreshCw,
  Send,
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
import { DevToolsLogPanel } from "./DevToolsLogPanel";
import { PrivateChannelGuide } from "./PrivateChannelGuide";

const PRIVATE_PREFIX = "private-";

interface LiveConsoleProps {
  app: AppPublicInfo;
}

export function LiveConsole({ app }: LiveConsoleProps) {
  const { copiedKey, copy } = useCopyToClipboard();
  const {
    connectionState,
    socketId,
    subscribedChannels,
    channelStatus,
    logs,
    wsError,
    subscribeChannel,
    unsubscribeChannel,
    toggleMarkLog,
    clearLogs,
    logHttpPublish,
    reconnect,
  } = useLiveConsole(app.id, app.appKey, app.isActive);

  // Subscribe form state
  const [channelInput, setChannelInput] = useState("chat-room-1");
  const [subscribeError, setSubscribeError] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);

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

    const name = channelInput.trim();
    const channel =
      isPrivate && name && !name.startsWith(PRIVATE_PREFIX)
        ? `${PRIVATE_PREFIX}${name}`
        : name;

    const parsed = subscribeChannelSchema.safeParse({ channel });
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
      logHttpPublish(res.channel, res.event, parsedData, res.delivered);
    } catch (err) {
      setPublishError(
        err instanceof ApiError ? err.message : "Failed to publish event",
      );
    } finally {
      setIsPublishing(false);
    }
  }

  function choosePrivate(next: boolean) {
    setIsPrivate(next);
    setSubscribeError(null);
    setChannelInput(next ? "user-42" : "chat-room-1");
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left: Channel Subscriptions + Live Feed */}
        <div className="min-w-0 space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold tracking-tight">
              Channel Subscriptions
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {isPrivate
                ? "Only approved users can listen. Type a name and subscribe: the console approves you, so there is nothing to set up here."
                : "Anyone with your app key can listen. Type a name and subscribe."}{" "}
              You don&apos;t create channels first.
            </p>

            <div
              role="group"
              aria-label="Channel type"
              className="mt-3 inline-flex rounded-full border border-border p-0.5"
            >
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={isPrivate === value}
                  onClick={() => choosePrivate(value)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background"
                >
                  {value ? <Lock className="h-3 w-3" /> : null}
                  {value ? "Private" : "Public"}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubscribe}
              className="mt-4 flex flex-wrap gap-2"
              noValidate
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {isPrivate ? (
                  <span className="shrink-0 font-mono text-sm text-muted-foreground">
                    {PRIVATE_PREFIX}
                  </span>
                ) : null}
                <Input
                  type="text"
                  aria-label="Channel name"
                  value={channelInput}
                  onChange={(e) => setChannelInput(e.target.value)}
                  placeholder="Channel name..."
                  disabled={!app.isActive}
                  className="h-10 flex-1 rounded-full bg-background px-4 text-sm"
                />
              </div>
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
                    {ch.startsWith(PRIVATE_PREFIX) ? (
                      <Lock className="h-3 w-3" aria-hidden />
                    ) : null}
                    <span>{ch}</span>
                    <span
                      className={
                        channelStatus[ch] === "joined"
                          ? "font-sans text-emerald-600 dark:text-emerald-400"
                          : channelStatus[ch] === "refused"
                            ? "font-sans text-destructive"
                            : "font-sans text-muted-foreground"
                      }
                    >
                      {channelStatus[ch] ?? "joining…"}
                    </span>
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

          <PrivateChannelGuide appKey={app.appKey} />

          <DevToolsLogPanel
            logs={logs}
            onToggleMark={toggleMarkLog}
            onClear={clearLogs}
          />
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
