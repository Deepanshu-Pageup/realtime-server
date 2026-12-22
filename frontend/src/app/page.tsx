"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/core/auth/authContext";
import { ThemeToggle } from "@/shared/components/ThemeToggle";

export default function HomePage() {
  const { user, isLoading, logout } = useAuth();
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
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <span className="font-mono text-sm font-semibold tracking-tight">
            {"// Realtime"}
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-muted-foreground">
              {user.email}
            </span>
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void logout()}
              className="rounded-full"
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {user.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your HttpOnly session is active. Project registry &amp; live console
          will live here next.
        </p>
      </main>
    </div>
  );
}
