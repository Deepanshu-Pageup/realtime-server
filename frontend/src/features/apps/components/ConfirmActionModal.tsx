"use client";

import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  isBusy = false,
  onConfirm,
  onClose,
}: ConfirmActionModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close"
            className="h-8 w-8 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isBusy}
            className="h-10 rounded-full px-5 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className={
              destructive
                ? "h-10 rounded-full bg-[#E14434] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#E14434]/90"
                : "h-10 rounded-full bg-foreground px-6 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
            }
          >
            {isBusy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Working...
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
