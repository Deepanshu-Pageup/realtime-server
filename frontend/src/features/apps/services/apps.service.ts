import { apiClient } from "@/core/api/client";
import type { ApiSuccessResponse, PaginationMeta } from "@/shared/types/api";
import type {
  AppPublicInfo,
  AppsListResult,
  AppWithCredentials,
  CreateAppPayload,
  ListAppsParams,
} from "../types/apps.types";

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export const appsService = {
  async listApps(params: ListAppsParams = {}): Promise<AppsListResult> {
    const res = await apiClient.post<ApiSuccessResponse<AppPublicInfo[]>>(
      "/apps/list",
      params,
    );

    return {
      items: res.data,
      meta: res.meta ?? DEFAULT_META,
    };
  },

  async createApp(input: CreateAppPayload): Promise<AppWithCredentials> {
    const res = await apiClient.post<ApiSuccessResponse<AppWithCredentials>>(
      "/apps",
      input,
    );
    return res.data;
  },

  async getAppById(id: string): Promise<AppPublicInfo> {
    const res = await apiClient.get<ApiSuccessResponse<AppPublicInfo>>(
      `/apps/${encodeURIComponent(id)}`,
    );
    return res.data;
  },

  async toggleApp(id: string): Promise<AppPublicInfo> {
    const res = await apiClient.patch<ApiSuccessResponse<AppPublicInfo>>(
      `/apps/${encodeURIComponent(id)}/toggle`,
    );
    return res.data;
  },

  async rotateSecret(id: string): Promise<AppWithCredentials> {
    const res = await apiClient.post<ApiSuccessResponse<AppWithCredentials>>(
      `/apps/${encodeURIComponent(id)}/rotate-secret`,
    );
    return res.data;
  },

  async deleteApp(id: string): Promise<void> {
    await apiClient.delete<{ ok: true; message: string }>(
      `/apps/${encodeURIComponent(id)}`,
    );
  },
};
