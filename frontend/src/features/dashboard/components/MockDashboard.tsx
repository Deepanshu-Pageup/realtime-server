"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, Boxes, Radio, Zap } from "lucide-react";
import { useAuth } from "@/core/auth/authContext";

const MOCK_METRICS = [
  {
    label: "Active Connections",
    value: "1,284",
    delta: "+12.4% vs yesterday",
    accent: "bg-[#5C8EA8]",
    icon: Radio,
  },
  {
    label: "Events / Min",
    value: "8,420",
    delta: "Peak 14.2k/min",
    accent: "bg-emerald-500",
    icon: Zap,
  },
  {
    label: "Avg Fan-Out",
    value: "4.2 ms",
    delta: "p99 11.8 ms",
    accent: "bg-[#5C8EA8]",
    icon: Activity,
  },
  {
    label: "Active Projects",
    value: "6",
    delta: "2 private channels",
    accent: "bg-[#E14434]",
    icon: Boxes,
  },
] as const;

const MOCK_HOURLY_TRAFFIC = [
  { hour: "09:00", count: 38 },
  { hour: "10:00", count: 56 },
  { hour: "11:00", count: 74 },
  { hour: "12:00", count: 62 },
  { hour: "13:00", count: 88 },
  { hour: "14:00", count: 95 },
  { hour: "15:00", count: 81 },
  { hour: "16:00", count: 69 },
] as const;

const MOCK_RECENT_CHANNELS = [
  { channel: "chat-room-1", app: "web-chat-prod", subscribers: 412, rate: "240/m" },
  { channel: "private-user-42", app: "saas-notifications", subscribers: 1, rate: "18/m" },
  { channel: "orders-live", app: "checkout-tracker", subscribers: 189, rate: "95/m" },
  { channel: "lobby-matchmaking", app: "arena-game", subscribers: 682, rate: "510/m" },
] as const;

export function MockDashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Dashboard
            </h1>
            <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Sample Telemetry
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back,{" "}
            <span className="font-medium text-foreground">
              {user?.name ?? "Developer"}
            </span>
            . Monitor realtime throughput or jump into your projects.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/docs"
            className="inline-flex h-10 items-center rounded-full border border-border px-4 text-xs font-medium hover:bg-accent transition-colors"
          >
            Read Docs
          </Link>
          <Link
            href="/apps"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90 transition-colors"
          >
            Manage Projects
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MOCK_METRICS.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {metric.label}
                </span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-muted/30">
                  <Icon className="h-3.5 w-3.5 text-foreground" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight">
                {metric.value}
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${metric.accent}`} />
                <span>{metric.delta}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Grid: Traffic Chart + Active Channels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">
                Event Fan-Out Volume
              </h2>
              <p className="text-xs text-muted-foreground">
                Simulated hourly WebSocket frame delivery
              </p>
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              Last 8h
            </span>
          </div>

          <div className="mt-6 flex h-48 items-end gap-3 px-2">
            {MOCK_HOURLY_TRAFFIC.map((bar) => (
              <div
                key={bar.hour}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <div className="flex h-36 w-full items-end">
                  <div
                    style={{ height: `${bar.count}%` }}
                    className="w-full rounded-t-md bg-[#5C8EA8]/80 transition-all hover:bg-[#5C8EA8]"
                    title={`${bar.hour}: ${bar.count}% capacity`}
                  />
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {bar.hour}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">
                Hot Channels
              </h2>
              <p className="text-xs text-muted-foreground">
                Sample active channel subscriptions
              </p>
            </div>
            <Link
              href="/apps"
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              View all →
            </Link>
          </div>

          <div className="divide-y divide-border">
            {MOCK_RECENT_CHANNELS.map((row) => (
              <div
                key={row.channel}
                className="flex items-center justify-between px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="font-mono font-medium text-foreground">
                    {row.channel}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{row.app}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-foreground">{row.subscribers} sockets</p>
                  <p className="mt-0.5 text-muted-foreground">{row.rate}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
