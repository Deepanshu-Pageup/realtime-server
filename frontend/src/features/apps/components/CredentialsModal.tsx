"use client";

import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import type { AppWithCredentials } from "../types/apps.types";

export type CredentialsModalMode = "created" | "rotated";

interface CredentialsModalProps {
  app: AppWithCredentials | null;
  mode: CredentialsModalMode;
  onClose: () => void;
}

interface CredentialRowProps {
  rowKey: string;
  label: string;
  value: string;
  badge?: string;
  highlight?: boolean;
  copiedKey: string | null;
  onCopy: (value: string, key: string) => void;
}

function CredentialRow({
  rowKey,
  label,
  value,
  badge,
  highlight = false,
  copiedKey,
  onCopy,
}: CredentialRowProps) {
  const isCopied = copiedKey === rowKey;

  return (
    <div
      className={
        highlight
          ? "flex items-center justify-between gap-3 rounded-lg border border-emerald-600/50 bg-emerald-600/5 px-3.5 py-2.5"
          : "flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5"
      }
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          {badge ? (
            <span
              className={
                highlight
                  ? "rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white"
                  : "rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
              }
            >
              {badge}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate font-mono text-xs">{value}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onCopy(value, rowKey)}
        className="h-8 shrink-0 rounded-full px-3 text-xs"
      >
        {isCopied ? (
          <>
            <Check className="mr-1.5 h-3.5 w-3.5 text-[#5C8EA8]" />
            Copied
          </>
        ) : (
          <>
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            Copy
          </>
        )}
      </Button>
    </div>
  );
}

export function CredentialsModal({
  app,
  mode,
  onClose,
}: CredentialsModalProps) {
  const { copiedKey, copy } = useCopyToClipboard();

  if (!app) {
    return null;
  }

  const isRotated = mode === "rotated";
  const title = isRotated ? "App Secret Rotated" : "Project Created";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Project:{" "}
              <span className="font-medium text-foreground">{app.name}</span>
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3.5 py-2.5 text-xs text-foreground">
          {isRotated ? (
            <>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Only your App Secret was rotated.
              </span>{" "}
              Your App ID and App Key remain unchanged. Save the new secret now
              — it will not be shown again.
            </>
          ) : (
            <>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Save your App Secret now.
              </span>{" "}
              For security, it is only shown once after creation or rotation.
            </>
          )}
        </div>

        {isRotated ? (
          <div className="mt-5 space-y-5">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
                Rotated Credential
              </p>
              <CredentialRow
                rowKey="appSecret"
                label="App Secret (Private)"
                value={app.appSecret}
                badge="New"
                highlight
                copiedKey={copiedKey}
                onCopy={(v, k) => void copy(v, k)}
              />
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Unchanged Credentials
              </p>
              <CredentialRow
                rowKey="id"
                label="App ID"
                value={app.id}
                badge="Unchanged"
                copiedKey={copiedKey}
                onCopy={(v, k) => void copy(v, k)}
              />
              <CredentialRow
                rowKey="appKey"
                label="App Key (Public)"
                value={app.appKey}
                badge="Unchanged"
                copiedKey={copiedKey}
                onCopy={(v, k) => void copy(v, k)}
              />
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <CredentialRow
              rowKey="id"
              label="App ID"
              value={app.id}
              copiedKey={copiedKey}
              onCopy={(v, k) => void copy(v, k)}
            />
            <CredentialRow
              rowKey="appKey"
              label="App Key (Public)"
              value={app.appKey}
              copiedKey={copiedKey}
              onCopy={(v, k) => void copy(v, k)}
            />
            <CredentialRow
              rowKey="appSecret"
              label="App Secret (Private)"
              value={app.appSecret}
              copiedKey={copiedKey}
              onCopy={(v, k) => void copy(v, k)}
            />
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full bg-foreground px-6 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
