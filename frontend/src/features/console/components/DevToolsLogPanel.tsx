"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Search,
  Terminal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import type {
  DevToolsLogEntry,
  DevToolsLogFilter,
} from "../types/console.types";

interface DevToolsLogPanelProps {
  logs: DevToolsLogEntry[];
  onToggleMark: (id: string) => void;
  onClear: (keepMarked?: boolean) => void;
  onTrimOld: () => void;
}

function formatTimeMs(iso: string): string {
  const date = new Date(iso);
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  const ms = String(date.getMilliseconds()).padStart(3, "0");
  return `${hh}:${mm}:${ss}.${ms}`;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return "—";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DevToolsLogPanel({
  logs,
  onToggleMark,
  onClear,
  onTrimOld,
}: DevToolsLogPanelProps) {
  const { copiedKey, copy } = useCopyToClipboard();
  const [filter, setFilter] = useState<DevToolsLogFilter>("all");
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const markedCount = useMemo(
    () => logs.filter((entry) => entry.marked).length,
    [logs],
  );

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();

    return logs.filter((entry) => {
      if (filter === "sent" && entry.direction !== "sent") {
        return false;
      }
      if (filter === "received" && entry.direction !== "received") {
        return false;
      }
      if (filter === "marked" && !entry.marked) {
        return false;
      }

      if (!q) {
        return true;
      }

      const haystack = `${entry.type} ${entry.channel ?? ""} ${JSON.stringify(entry.payload)}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [logs, filter, query]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleExport() {
    const dataToExport = filter === "marked" ? filteredLogs : logs;
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ws-devtools-logs-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const filterTabs: { value: DevToolsLogFilter; label: string }[] = [
    { value: "all", label: `All (${logs.length})` },
    { value: "sent", label: "↑ Sent" },
    { value: "received", label: "↓ Received" },
    { value: "marked", label: `★ Marked (${markedCount})` },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      {/* DevTools Header */}
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold tracking-tight">
              WebSocket DevTools Inspector
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={logs.length === 0}
              className="h-8 rounded-full px-3 text-xs"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export
            </Button>
            {logs.length > 10 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onTrimOld}
                className="h-8 rounded-full px-3 text-xs"
              >
                Clear Old
              </Button>
            ) : null}
            {markedCount > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onClear(true)}
                className="h-8 rounded-full px-3 text-xs"
              >
                Clear Unmarked
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onClear(false)}
              disabled={logs.length === 0}
              className="h-8 rounded-full px-3 text-xs"
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </div>

        {/* Filter Pills + Search */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap items-center rounded-full border border-border bg-muted/40 p-1 self-start">
            {filterTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                  filter === tab.value
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter frames..."
              className="h-8 rounded-full bg-background pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Frames Table */}
      <div className="max-h-[460px] divide-y divide-border overflow-y-auto">
        {filteredLogs.length === 0 ? (
          <div className="px-5 py-14 text-center text-xs text-muted-foreground">
            {logs.length === 0
              ? "Waiting for WebSocket frames. Subscribe to a channel or publish a test event."
              : "No frames match your current filter."}
          </div>
        ) : (
          filteredLogs.map((entry) => {
            const isExpanded = expandedIds.has(entry.id);
            const preview = JSON.stringify(entry.payload);

            return (
              <div
                key={entry.id}
                className={cn(
                  "transition-colors",
                  entry.marked
                    ? "border-l-2 border-l-amber-500 bg-amber-500/5"
                    : "hover:bg-muted/20",
                )}
              >
                <div className="flex items-center gap-2 px-4 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleExpand(entry.id)}
                    aria-label={isExpanded ? "Collapse frame" : "Expand frame"}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {/* Direction */}
                  <span
                    title={entry.direction}
                    className="inline-flex w-4 shrink-0 justify-center"
                  >
                    {entry.direction === "sent" ? (
                      <ArrowUp className="h-3.5 w-3.5 text-emerald-500" />
                    ) : entry.direction === "received" ? (
                      <ArrowDown className="h-3.5 w-3.5 text-[#5C8EA8]" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
                    )}
                  </span>

                  {/* Type + Channel */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(entry.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left font-mono"
                  >
                    <span className="shrink-0 font-semibold text-foreground">
                      {entry.type}
                    </span>
                    {entry.channel ? (
                      <span className="shrink-0 rounded-full bg-[#5C8EA8]/15 px-2 py-0.5 text-[10px] font-medium text-[#5C8EA8]">
                        {entry.channel}
                      </span>
                    ) : null}
                    <span className="truncate text-[11px] text-muted-foreground">
                      {preview}
                    </span>
                  </button>

                  {/* Size + Timestamp */}
                  <span className="hidden shrink-0 font-mono text-[11px] text-muted-foreground sm:inline">
                    {formatBytes(entry.sizeBytes)}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {formatTimeMs(entry.timestamp)}
                  </span>

                  {/* Mark / Bookmark Button */}
                  <button
                    type="button"
                    onClick={() => onToggleMark(entry.id)}
                    aria-label={entry.marked ? "Unmark log" : "Mark log"}
                    title={entry.marked ? "Unmark log" : "Mark / bookmark log"}
                    className={cn(
                      "rounded-full p-1 transition-colors",
                      entry.marked
                        ? "text-amber-500 hover:text-amber-600"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Bookmark
                      className={cn(
                        "h-3.5 w-3.5",
                        entry.marked && "fill-current",
                      )}
                    />
                  </button>
                </div>

                {isExpanded ? (
                  <div className="border-t border-border/60 bg-muted/20 px-10 py-3">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-mono uppercase tracking-wider">
                        {entry.direction} • {entry.type}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          void copy(
                            JSON.stringify(entry.payload, null, 2),
                            entry.id,
                          )
                        }
                        className="h-6 rounded-full px-2.5 text-[11px]"
                      >
                        {copiedKey === entry.id ? (
                          <>
                            <Check className="mr-1 h-3 w-3 text-emerald-500" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-3 w-3" />
                            Copy JSON
                          </>
                        )}
                      </Button>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs">
                      {JSON.stringify(entry.payload, null, 2)}
                    </pre>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
