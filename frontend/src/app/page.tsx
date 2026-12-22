"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/core/auth/authContext";
import { MockDashboard } from "@/features/dashboard";
import { DashboardShell } from "@/shared/components/DashboardShell";
import { DashboardSkeleton } from "@/shared/components/DashboardSkeleton";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <DashboardSkeleton />;
  }

  return (
    <DashboardShell>
      <MockDashboard />
    </DashboardShell>
  );
}
