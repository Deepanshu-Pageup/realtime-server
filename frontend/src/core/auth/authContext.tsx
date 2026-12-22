"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiClient, registerUnauthorizedHandler } from "@/core/api/client";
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

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (input: LoginPayload) => Promise<AuthUser>;
  register: (input: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await apiClient.get<ApiSuccessResponse<AuthUser>>(
        "/auth/me",
        { skipUnauthorizedHandler: true },
      );
      setUser(res.data);
      return res.data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
    });

    let active = true;
    void (async () => {
      await refreshUser();
      if (active) {
        setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      registerUnauthorizedHandler(null);
    };
  }, [refreshUser]);

  const login = useCallback(async (input: LoginPayload): Promise<AuthUser> => {
    const res = await apiClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      "/auth/login",
      input,
      { skipUnauthorizedHandler: true },
    );
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (input: RegisterPayload): Promise<AuthUser> => {
      const res = await apiClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
        "/auth/register",
        input,
        { skipUnauthorizedHandler: true },
      );
      setUser(res.data.user);
      return res.data.user;
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    await apiClient.post<{ ok: true; message: string }>(
      "/auth/logout",
      undefined,
      { skipUnauthorizedHandler: true },
    );
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
