import { apiClient } from "@/core/api/client";
import type { ApiSuccessResponse } from "@/shared/types/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export const authService = {
  async getMe(): Promise<AuthUser> {
    const res = await apiClient.get<ApiSuccessResponse<AuthUser>>("/auth/me", {
      skipUnauthorizedHandler: true,
    });
    return res.data;
  },

  async login(input: LoginPayload): Promise<AuthUser> {
    const res = await apiClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      "/auth/login",
      input,
      { skipUnauthorizedHandler: true },
    );
    return res.data.user;
  },

  async register(input: RegisterPayload): Promise<AuthUser> {
    const res = await apiClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      "/auth/register",
      input,
      { skipUnauthorizedHandler: true },
    );
    return res.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post<{ ok: true; message: string }>(
      "/auth/logout",
      undefined,
      { skipUnauthorizedHandler: true },
    );
  },
};
