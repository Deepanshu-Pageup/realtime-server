"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  KeyRound,
  Power,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared/components/DataTable";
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

  const columns = useMemo<DataTableColumn<AppPublicInfo, AppSortField>[]>(
    () => [
      {
        id: "name",
        header: "Project",
        sortField: "name",
        cellClassName: "font-medium",
        render: (app) => app.name,
      },
      {
        id: "id",
        header: "App ID",
        render: (app) => {
          const isCopied = copiedKey === app.id;
          return (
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
          );
        },
      },
      {
        id: "status",
        header: "Status",
        render: (app) => (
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
        ),
      },
      {
        id: "createdAt",
        header: "Created",
        sortField: "createdAt",
        cellClassName: "text-xs text-muted-foreground",
        render: (app) => formatDate(app.createdAt),
      },
      {
        id: "actions",
        header: "Actions",
        align: "right",
        render: (app) => {
          const isBusy = busyAppId === app.id;
          return (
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
                title={app.isActive ? "Deactivate app" : "Activate app"}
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
          );
        },
      },
    ],
    [busyAppId, copiedKey, copy, onDelete, onRotateSecret, onToggle],
  );

  return (
    <DataTable
      columns={columns}
      data={items}
      getRowKey={(app) => app.id}
      isLoading={isLoading}
      emptyTitle="No projects found"
      emptyDescription="Create your first realtime project to generate an appKey and appSecret."
      sortBy={sortBy}
      sortOrder={sortOrder}
      onToggleSort={onToggleSort}
      meta={meta}
      onPageChange={onPageChange}
      itemLabel="project"
    />
  );
}
