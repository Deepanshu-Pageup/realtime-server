"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/shared/types/api";

export type DataTableSortOrder = "asc" | "desc";

export interface DataTableColumn<TData, TSortField extends string = string> {
  id: string;
  header: string;
  sortField?: TSortField;
  align?: "left" | "right";
  headerClassName?: string;
  cellClassName?: string;
  render: (row: TData) => ReactNode;
}

interface DataTableProps<TData, TSortField extends string = string> {
  columns: DataTableColumn<TData, TSortField>[];
  data: TData[];
  getRowKey: (row: TData) => string;
  isLoading?: boolean;
  skeletonRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  sortBy?: TSortField;
  sortOrder?: DataTableSortOrder;
  onToggleSort?: (field: TSortField) => void;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  itemLabel?: string;
}

function SortIndicator<TSortField extends string>({
  field,
  activeField,
  order,
}: {
  field: TSortField;
  activeField: TSortField | undefined;
  order: DataTableSortOrder | undefined;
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

export function DataTable<TData, TSortField extends string = string>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  skeletonRows = 4,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filters.",
  sortBy,
  sortOrder,
  onToggleSort,
  meta,
  onPageChange,
  itemLabel = "item",
}: DataTableProps<TData, TSortField>) {
  if (isLoading && data.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/30 px-5 py-3.5">
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              {columns.map((col) => (
                <Skeleton key={col.id} className="h-4 flex-1 max-w-32" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-sm font-medium">{emptyTitle}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const isRight = col.align === "right";
              return (
                <TableHead
                  key={col.id}
                  className={cn(
                    "h-auto px-5 py-3.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground",
                    isRight && "text-right",
                    col.headerClassName,
                  )}
                >
                  {col.sortField && onToggleSort ? (
                    <button
                      type="button"
                      onClick={() => onToggleSort(col.sortField!)}
                      className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                    >
                      <span>{col.header}</span>
                      <SortIndicator
                        field={col.sortField}
                        activeField={sortBy}
                        order={sortOrder}
                      />
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.map((row) => (
            <TableRow key={getRowKey(row)} className="hover:bg-muted/20">
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  className={cn(
                    "px-5 py-4",
                    col.align === "right" && "text-right",
                    col.cellClassName,
                  )}
                >
                  {col.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {meta && onPageChange ? (
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
          <span>
            Showing {data.length} of {meta.total} {itemLabel}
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
      ) : null}
    </div>
  );
}
