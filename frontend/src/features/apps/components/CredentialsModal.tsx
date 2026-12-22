"use client";

import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import type { AppWithCredentials } from "../types/apps.types";

interface CredentialsModalProps {
  app: AppWithCredentials | null;
  title: string;
  onClose: () => void;
}

export function CredentialsModal({
  app,
  title,
  onClose,
}: CredentialsModalProps) {
  const { copiedKey, copy } = useCopyToClipboard();

  if (!app) {
    return null;
  }

  const rows = [
    { key: "id", label: "App ID", value: app.id },
    { key: "appKey", label: "App Key (Public)", value: app.appKey },
    { key: "appSecret", label: "App Secret (Private)", value: app.appSecret },
  ];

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
              Project: <span className="font-medium text-foreground">{app.name}</span>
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

        <div className="mt-4 rounded-lg border border-[#E14434]/30 bg-[#E14434]/10 px-3.5 py-2.5 text-xs text-foreground">
          <span className="font-semibold text-[#E14434]">Save your App Secret now.</span>{" "}
          For security, it is only shown once after creation or rotation.
        </div>

        <div className="mt-5 space-y-3">
          {rows.map((row) => {
            const isCopied = copiedKey === row.key;
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {row.label}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs">
                    {row.value}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copy(row.value, row.key)}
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
          })}
        </div>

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
