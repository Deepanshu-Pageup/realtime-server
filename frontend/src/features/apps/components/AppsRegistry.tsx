"use client";

import { useState } from "react";
import { useAppsRegistry } from "../hooks/useAppsRegistry";
import type { AppPublicInfo, AppWithCredentials } from "../types/apps.types";
import { AppsTable } from "./AppsTable";
import { AppsToolbar } from "./AppsToolbar";
import { ConfirmActionModal } from "./ConfirmActionModal";
import { CreateAppModal } from "./CreateAppModal";
import {
  CredentialsModal,
  type CredentialsModalMode,
} from "./CredentialsModal";

export function AppsRegistry() {
  const {
    items,
    meta,
    setPage,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    isLoading,
    error,
    busyAppId,
    createApp,
    toggleApp,
    rotateSecret,
    deleteApp,
  } = useAppsRegistry();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [credentialsModal, setCredentialsModal] = useState<{
    mode: CredentialsModalMode;
    app: AppWithCredentials;
  } | null>(null);
  const [pendingRotate, setPendingRotate] = useState<AppPublicInfo | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<AppPublicInfo | null>(
    null,
  );

  async function handleConfirmRotate() {
    if (!pendingRotate) {
      return;
    }
    const target = pendingRotate;
    const rotated = await rotateSecret(target.id);
    setPendingRotate(null);
    setCredentialsModal({
      mode: "rotated",
      app: rotated,
    });
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }
    const target = pendingDelete;
    await deleteApp(target.id);
    setPendingDelete(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Project Registry
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your tenant apps, rotate secrets, and launch live WebSocket
          consoles.
        </p>
      </div>

      <AppsToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onOpenCreate={() => setIsCreateOpen(true)}
      />

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      <AppsTable
        items={items}
        meta={meta}
        isLoading={isLoading}
        busyAppId={busyAppId}
        onPageChange={setPage}
        onToggle={(app) => void toggleApp(app.id)}
        onRotateSecret={(app) => setPendingRotate(app)}
        onDelete={(app) => setPendingDelete(app)}
      />

      <CreateAppModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={createApp}
        onCreated={(app) =>
          setCredentialsModal({
            mode: "created",
            app,
          })
        }
      />

      <CredentialsModal
        app={credentialsModal?.app ?? null}
        mode={credentialsModal?.mode ?? "created"}
        onClose={() => setCredentialsModal(null)}
      />

      <ConfirmActionModal
        open={pendingRotate !== null}
        title="Rotate App Secret?"
        description={`Rotating the secret for "${pendingRotate?.name ?? ""}" will immediately disconnect active WebSocket clients and invalidate the previous appSecret.`}
        confirmLabel="Rotate Secret"
        isBusy={pendingRotate !== null && busyAppId === pendingRotate.id}
        onConfirm={() => void handleConfirmRotate()}
        onClose={() => setPendingRotate(null)}
      />

      <ConfirmActionModal
        open={pendingDelete !== null}
        title="Delete Project?"
        description={`Deleting "${pendingDelete?.name ?? ""}" will disable the app and disconnect all active WebSocket subscribers.`}
        confirmLabel="Delete"
        destructive
        isBusy={pendingDelete !== null && busyAppId === pendingDelete.id}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
