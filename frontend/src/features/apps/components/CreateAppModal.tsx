"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/core/api/apiError";
import { createAppFormSchema } from "../services/apps.schema";
import type {
  AppWithCredentials,
  CreateAppPayload,
} from "../types/apps.types";

interface CreateAppModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateAppPayload) => Promise<AppWithCredentials>;
  onCreated: (app: AppWithCredentials) => void;
}

export function CreateAppModal({
  open,
  onClose,
  onCreate,
  onCreated,
}: CreateAppModalProps) {
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) {
    return null;
  }

  function handleClose() {
    if (isSubmitting) {
      return;
    }
    setName("");
    setFieldError(null);
    setServerError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const parsed = createAppFormSchema.safeParse({ name });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.name?.[0] ?? "Invalid name");
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const created = await onCreate(parsed.data);
      setName("");
      onClose();
      onCreated(created);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Failed to create project",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Create Project
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Provision a new tenant-isolated appKey and appSecret.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {serverError ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {serverError}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label
              htmlFor="create-app-name"
              className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
            >
              Project Name
            </Label>
            <Input
              id="create-app-name"
              type="text"
              placeholder="e.g. chat-app-prod"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldError)}
              className="h-11 rounded-lg bg-background"
              autoFocus
            />
            {fieldError ? (
              <p className="text-xs text-destructive">{fieldError}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="h-10 rounded-full px-5 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 rounded-full bg-foreground px-6 text-xs font-semibold uppercase tracking-[0.12em] text-background hover:bg-foreground/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
