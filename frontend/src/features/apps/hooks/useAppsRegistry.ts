"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/core/api/apiError";
import { useDebounce } from "@/shared/hooks/useDebounce";
import type { PaginationMeta } from "@/shared/types/api";
import { appsService } from "../services/apps.service";
import type {
  AppPublicInfo,
  AppSortField,
  AppWithCredentials,
  CreateAppPayload,
  SortOrder,
} from "../types/apps.types";

export type AppStatusFilter = "all" | "active" | "inactive";

const ACTION_MIN_DELAY_MS = 400;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export function useAppsRegistry() {
  const [items, setItems] = useState<AppPublicInfo[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppStatusFilter>("all");
  const [sortBy, setSortBy] = useState<AppSortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [reloadTick, setReloadTick] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search.trim(), 300);

  useEffect(() => {
    let active = true;

    void appsService
      .listApps({
        page,
        limit: 10,
        sortBy,
        sortOrder,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter !== "all"
          ? { isActive: statusFilter === "active" }
          : {}),
      })
      .then((result) => {
        if (!active) {
          return;
        }
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setError(
          err instanceof ApiError ? err.message : "Failed to load projects",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, debouncedSearch, statusFilter, sortBy, sortOrder, reloadTick]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const handlePageChange = useCallback((nextPage: number) => {
    setIsLoading(true);
    setPage(nextPage);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setIsLoading(true);
    setSearch(value);
    setPage(1);
  }, []);

  const handleStatusFilterChange = useCallback((next: AppStatusFilter) => {
    setIsLoading(true);
    setStatusFilter(next);
    setPage(1);
  }, []);

  const handleSortChange = useCallback(
    (field: AppSortField, order: SortOrder) => {
      setIsLoading(true);
      setSortBy(field);
      setSortOrder(order);
      setPage(1);
    },
    [],
  );

  const toggleSort = useCallback(
    (field: AppSortField) => {
      setIsLoading(true);
      if (sortBy === field) {
        setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortBy(field);
        setSortOrder(field === "name" ? "asc" : "desc");
      }
      setPage(1);
    },
    [sortBy],
  );

  const createApp = useCallback(
    async (input: CreateAppPayload): Promise<AppWithCredentials> => {
      const created = await appsService.createApp(input);
      setIsLoading(true);
      setPage(1);
      setReloadTick((t) => t + 1);
      return created;
    },
    [],
  );

  const toggleApp = useCallback(async (id: string): Promise<void> => {
    setBusyAppId(id);
    setError(null);

    try {
      const [updated] = await Promise.all([
        appsService.toggleApp(id),
        sleep(ACTION_MIN_DELAY_MS),
      ]);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update project",
      );
    } finally {
      setBusyAppId(null);
    }
  }, []);

  const rotateSecret = useCallback(
    async (id: string): Promise<AppWithCredentials> => {
      setBusyAppId(id);
      setError(null);

      try {
        const [rotated] = await Promise.all([
          appsService.rotateSecret(id),
          sleep(ACTION_MIN_DELAY_MS),
        ]);
        return rotated;
      } finally {
        setBusyAppId(null);
      }
    },
    [],
  );

  const deleteApp = useCallback(
    async (id: string): Promise<void> => {
      setBusyAppId(id);
      setError(null);

      try {
        await Promise.all([
          appsService.deleteApp(id),
          sleep(ACTION_MIN_DELAY_MS),
        ]);
        refresh();
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Failed to delete project",
        );
      } finally {
        setBusyAppId(null);
      }
    },
    [refresh],
  );

  return {
    items,
    meta,
    page,
    setPage: handlePageChange,
    search,
    setSearch: handleSearchChange,
    statusFilter,
    setStatusFilter: handleStatusFilterChange,
    sortBy,
    sortOrder,
    setSort: handleSortChange,
    toggleSort,
    isLoading,
    error,
    busyAppId,
    refresh,
    createApp,
    toggleApp,
    rotateSecret,
    deleteApp,
  };
}
