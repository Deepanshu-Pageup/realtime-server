"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ApiError } from "@/core/api/apiError";
import { useAuth } from "@/core/auth/authContext";
import { appsService, type AppPublicInfo } from "@/features/apps";
import { LiveConsole } from "@/features/console";
import { DashboardShell } from "@/shared/components/DashboardShell";
import { DashboardSkeleton } from "@/shared/components/DashboardSkeleton";

export default function AppConsolePage() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  const [app, setApp] = useState<AppPublicInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingApp, setIsLoadingApp] = useState(true);

  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login");
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    if (isAuthLoading || !user || !id) {
      return;
    }

    let active = true;

    void appsService
      .getAppById(id)
      .then((data) => {
        if (!active) {
          return;
        }
        setApp(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setError(
          err instanceof ApiError ? err.message : "Failed to load project",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoadingApp(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, isAuthLoading, user]);

  if (isAuthLoading || !user || isLoadingApp) {
    return <DashboardSkeleton />;
  }

  if (error || !app) {
    return (
      <DashboardShell>
        <div className="space-y-4 rounded-xl border border-border bg-card p-6">
          <p className="text-sm font-medium text-destructive">
            {error ?? "Project not found"}
          </p>
          <Link
            href="/apps"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <LiveConsole app={app} />
    </DashboardShell>
  );
}
