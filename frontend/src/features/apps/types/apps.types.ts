import type { PaginationMeta } from "@/shared/types/api";

export interface AppPublicInfo {
  id: string;
  name: string;
  appKey: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppWithCredentials extends AppPublicInfo {
  appKey: string;
  appSecret: string;
}

export interface CreateAppPayload {
  name: string;
}

export type AppSortField = "name" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface ListAppsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  sortBy?: AppSortField;
  sortOrder?: SortOrder;
}

export interface AppsListResult {
  items: AppPublicInfo[];
  meta: PaginationMeta;
}
