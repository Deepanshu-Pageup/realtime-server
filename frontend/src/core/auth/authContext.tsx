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
import { registerUnauthorizedHandler } from "@/core/api/client";
import {
  authService,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from "@/features/auth/services/auth.service";

export type { AuthUser, LoginPayload, RegisterPayload };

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
      const me = await authService.getMe();
      setUser(me);
      return me;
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
    const loggedInUser = await authService.login(input);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(
    async (input: RegisterPayload): Promise<AuthUser> => {
      const registeredUser = await authService.register(input);
      setUser(registeredUser);
      return registeredUser;
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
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
