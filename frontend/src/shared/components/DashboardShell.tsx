"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/core/auth/authContext";
import { ThemeToggle } from "./ThemeToggle";

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-mono text-sm font-semibold tracking-tight hover:opacity-80 transition-opacity"
            >
              {"// Realtime"}
            </Link>
            <nav className="hidden sm:flex items-center gap-5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              <Link href="/" className="text-foreground">
                Projects
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <span className="hidden sm:inline font-mono text-xs text-muted-foreground">
                {user.email}
              </span>
            ) : null}
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void logout()}
              className="h-9 rounded-full px-4 text-xs"
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}
