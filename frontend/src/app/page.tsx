"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/core/auth/authContext";
import { AppsRegistry } from "@/features/apps";
import { DashboardShell } from "@/shared/components/DashboardShell";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Loading session...
        </p>
      </main>
    );
  }

  return (
    <DashboardShell>
      <AppsRegistry />
    </DashboardShell>
  );
}
