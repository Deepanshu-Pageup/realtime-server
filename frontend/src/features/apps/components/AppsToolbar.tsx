"use client";

import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AppStatusFilter } from "../hooks/useAppsRegistry";
import type { AppSortField, SortOrder } from "../types/apps.types";

interface AppsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: AppStatusFilter;
  onStatusFilterChange: (next: AppStatusFilter) => void;
  sortBy: AppSortField;
  sortOrder: SortOrder;
  onSortChange: (field: AppSortField, order: SortOrder) => void;
  onOpenCreate: () => void;
}

const FILTER_OPTIONS: { value: AppStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const SORT_OPTIONS: {
  label: string;
  field: AppSortField;
  order: SortOrder;
}[] = [
  { label: "Newest", field: "createdAt", order: "desc" },
  { label: "Oldest", field: "createdAt", order: "asc" },
  { label: "Name A–Z", field: "name", order: "asc" },
  { label: "Name Z–A", field: "name", order: "desc" },
];

export function AppsToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortBy,
  sortOrder,
  onSortChange,
  onOpenCreate,
}: AppsToolbarProps) {
  const currentSortValue = `${sortBy}:${sortOrder}`;
  const currentSortLabel =
    SORT_OPTIONS.find(
      (opt) => opt.field === sortBy && opt.order === sortOrder,
    )?.label ?? "Newest";

  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-3">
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

        <div className="inline-flex items-center rounded-full border border-border bg-muted/40 p-1">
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

        <Select
          value={currentSortValue}
          onValueChange={(value) => {
            if (!value) {
              return;
            }
            const [field, order] = value.split(":") as [
              AppSortField,
              SortOrder,
            ];
            onSortChange(field, order);
          }}
        >
          <SelectTrigger
            aria-label="Sort projects"
            className="h-10 w-[160px] rounded-full bg-background px-4 text-xs font-medium"
          >
            <SelectValue>Sort: {currentSortLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent align="start">
            {SORT_OPTIONS.map((opt) => (
              <SelectItem
                key={`${opt.field}:${opt.order}`}
                value={`${opt.field}:${opt.order}`}
                className="text-xs"
              >
                Sort: {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        onClick={onOpenCreate}
        className="h-10 shrink-0 rounded-full bg-foreground px-5 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
      >
        <Plus className="mr-1.5 h-4 w-4" />
        New Project
      </Button>
    </div>
  );
}
