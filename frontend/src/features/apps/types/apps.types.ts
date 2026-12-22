import type { PaginationMeta } from "@/shared/types/api";

export interface AppPublicInfo {
  id: string;
  name: string;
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

export interface ListAppsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface AppsListResult {
  items: AppPublicInfo[];
  meta: PaginationMeta;
}
