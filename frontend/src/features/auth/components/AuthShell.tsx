"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import type { AuthMode } from "../types/auth.types";

interface AuthShellProps {
  mode: AuthMode;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ mode, title, subtitle, children }: AuthShellProps) {
  const switchHref = mode === "login" ? "/register" : "/login";
  const switchLabel = mode === "login" ? "SIGN UP" : "LOG IN";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Swiss-grid Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link
            href="/"
            className="font-mono text-sm font-semibold tracking-tight hover:opacity-80 transition-opacity"
          >
            {"// Realtime"}
          </Link>

          <div className="flex items-center gap-4 sm:gap-6">
            <nav className="hidden sm:flex items-center gap-6 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              <span className="text-foreground/80">WS Engine</span>
              <span>HMAC Auth</span>
              <span>Zero-Dep SDK</span>
            </nav>

            <ThemeToggle />

            <Link
              href={switchHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-background transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {switchLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Grid */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left Column: Editorial Headline + Form */}
        <section className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:py-14">
          <div className="mx-auto w-full max-w-md lg:mx-0">
            <div className="mb-6 flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 text-xl leading-none text-foreground"
              >
                ✦
              </span>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="mt-8">{children}</div>
          </div>

          <p className="mt-10 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="text-[#E14434] font-semibold">*</span>
            <span>
              Protected by HttpOnly session cookies &amp; tenant-isolated
              channels.
            </span>
          </p>
        </section>

        {/* Right Column: Bauhaus Geometric WebSocket Mesh */}
        <aside className="relative hidden overflow-hidden border-l border-border bg-muted/30 lg:flex items-center justify-center p-10">
          <svg
            viewBox="0 0 420 480"
            className="h-full w-full max-w-[400px]"
            aria-hidden="true"
          >
            {/* Soft blue starburst shapes */}
            <g className="text-[#5C8EA8]/25" fill="currentColor">
              <circle cx="330" cy="110" r="54" />
              <circle cx="290" cy="365" r="20" />
              <circle cx="348" cy="355" r="16" />
              <circle cx="322" cy="405" r="18" />
            </g>

            {/* Mesh connections */}
            <g
              className="stroke-foreground/75"
              strokeWidth="2"
              fill="none"
            >
              <line x1="95" y1="75" x2="185" y2="35" />
              <line x1="95" y1="75" x2="135" y2="155" />
              <line x1="185" y1="35" x2="255" y2="95" />
              <line x1="135" y1="155" x2="255" y2="95" />
              <line x1="95" y1="75" x2="255" y2="95" />
            </g>

            {/* Coral triangle */}
            <polygon points="155,60 225,65 182,128" fill="#E14434" />

            {/* Mesh nodes */}
            <g className="fill-foreground">
              <rect x="78" y="58" width="34" height="34" rx="7" />
              <rect x="168" y="18" width="34" height="34" rx="7" />
              <rect x="118" y="138" width="34" height="34" rx="7" />
              <rect x="238" y="78" width="34" height="34" rx="7" />
            </g>

            {/* Steel-blue pill toggle shape */}
            <g transform="translate(80, 210) rotate(-18)">
              <rect width="230" height="106" rx="53" fill="#5C8EA8" />
              <circle cx="176" cy="53" r="34" className="fill-background" />
            </g>

            {/* Coral accent wave bottom-left */}
            <path
              d="M0 300 C48 310, 62 385, 95 480 L0 480 Z"
              fill="#E14434"
            />

            {/* Geometric pointer arrow */}
            <g transform="translate(175, 315) rotate(-12)">
              <polygon
                points="55,0 115,105 70,95 62,165 36,162 44,92 0,98"
                className="fill-foreground"
              />
            </g>
          </svg>
        </aside>
      </main>

      {/* Bottom Metric Strip */}
      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4">
            <p className="text-lg font-semibold tracking-tight">Sub-10ms</p>
            <p className="text-xs text-muted-foreground">
              In-memory channel fan-out
            </p>
          </div>
          <div className="px-6 py-4">
            <p className="text-lg font-semibold tracking-tight">HMAC-SHA256</p>
            <p className="text-xs text-muted-foreground">
              Private channel verification
            </p>
          </div>
          <div className="px-6 py-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold tracking-tight">Zero-Dep</p>
              <p className="text-xs text-muted-foreground">
                Drop-in TypeScript SDK
              </p>
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              /ws • v1
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
