"use client";

import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AppStatusFilter } from "../hooks/useAppsRegistry";

interface AppsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: AppStatusFilter;
  onStatusFilterChange: (next: AppStatusFilter) => void;
  onOpenCreate: () => void;
}

const FILTER_OPTIONS: { value: AppStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "disabled", label: "Disabled" },
];

export function AppsToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onOpenCreate,
}: AppsToolbarProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name or ID..."
            className="h-10 rounded-full bg-background pl-9 text-sm"
          />
        </div>

        <div className="inline-flex items-center rounded-full border border-border p-1 bg-muted/40 self-start">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onStatusFilterChange(opt.value)}
              className={cn(
                "rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
                statusFilter === opt.value
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Button
        type="button"
        onClick={onOpenCreate}
        className="h-10 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
      >
        <Plus className="mr-1.5 h-4 w-4" />
        New Project
      </Button>
    </div>
  );
}
