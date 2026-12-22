"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Check,
  Copy,
  KeyRound,
  Power,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import type { PaginationMeta } from "@/shared/types/api";
import type {
  AppPublicInfo,
  AppSortField,
  SortOrder,
} from "../types/apps.types";

interface AppsTableProps {
  items: AppPublicInfo[];
  meta: PaginationMeta;
  isLoading: boolean;
  busyAppId: string | null;
  sortBy: AppSortField;
  sortOrder: SortOrder;
  onToggleSort: (field: AppSortField) => void;
  onPageChange: (page: number) => void;
  onToggle: (app: AppPublicInfo) => void;
  onRotateSecret: (app: AppPublicInfo) => void;
  onDelete: (app: AppPublicInfo) => void;
}

function SortIcon({
  field,
  activeField,
  order,
}: {
  field: AppSortField;
  activeField: AppSortField;
  order: SortOrder;
}) {
  if (field !== activeField) {
    return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />;
  }
  return order === "asc" ? (
    <ArrowUp className="h-3.5 w-3.5 text-foreground" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-foreground" />
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AppsTable({
  items,
  meta,
  isLoading,
  busyAppId,
  sortBy,
  sortOrder,
  onToggleSort,
  onPageChange,
  onToggle,
  onRotateSecret,
  onDelete,
}: AppsTableProps) {
  const { copiedKey, copy } = useCopyToClipboard();

  if (isLoading && items.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/30 px-5 py-3.5">
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between px-5 py-4"
            >
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="hidden h-4 w-24 sm:block" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-20 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="border border-dashed border-border rounded-xl py-16 px-6 text-center">
        <p className="text-sm font-medium">No projects found</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Create your first realtime project to generate an appKey and
          appSecret.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/30 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            <tr>
              <th className="px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => onToggleSort("name")}
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <span>Project</span>
                  <SortIcon
                    field="name"
                    activeField={sortBy}
                    order={sortOrder}
                  />
                </button>
              </th>
              <th className="px-5 py-3.5">App ID</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => onToggleSort("createdAt")}
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <span>Created</span>
                  <SortIcon
                    field="createdAt"
                    activeField={sortBy}
                    order={sortOrder}
                  />
                </button>
              </th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((app) => {
              const isBusy = busyAppId === app.id;
              const isCopied = copiedKey === app.id;

              return (
                <tr
                  key={app.id}
                  className="transition-colors hover:bg-muted/20"
                >
                  <td className="px-5 py-4 font-medium">{app.name}</td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => void copy(app.id, app.id)}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors"
                      title="Copy App ID"
                    >
                      <span>{app.id.slice(0, 8)}...</span>
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-[#5C8EA8]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>
                  <td className="px-5 py-4">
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
                  </td>
                  <td className="px-5 py-4 text-xs text-muted-foreground">
                    {formatDate(app.createdAt)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/apps/${app.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium hover:bg-accent transition-colors"
                      >
                        Console
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => onToggle(app)}
                        title={app.isActive ? "Disable app" : "Enable app"}
                        className="h-8 w-8 rounded-full"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => onRotateSecret(app)}
                        title="Rotate appSecret"
                        className="h-8 w-8 rounded-full"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => onDelete(app)}
                        title="Delete project"
                        className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
        <span>
          Showing {items.length} of {meta.total} project
          {meta.total === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!meta.hasPrevPage || isLoading}
            onClick={() => onPageChange(meta.page - 1)}
            className="h-8 rounded-full px-3 text-xs"
          >
            Prev
          </Button>
          <span className="font-mono text-xs">
            {meta.totalPages === 0
              ? "0 / 0"
              : `${meta.page} / ${meta.totalPages}`}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!meta.hasNextPage || isLoading}
            onClick={() => onPageChange(meta.page + 1)}
            className="h-8 rounded-full px-3 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
