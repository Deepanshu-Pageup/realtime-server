"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/core/auth/authContext";

export function useRedirectIfAuthenticated(destination = "/"): {
  isCheckingAuth: boolean;
} {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(destination);
    }
  }, [isLoading, user, router, destination]);

  return { isCheckingAuth: isLoading || Boolean(user) };
}
