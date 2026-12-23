"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * `navigator.clipboard` only exists on HTTPS or localhost, so fall back to the
 * legacy copy command when the dashboard is opened over plain HTTP by LAN IP.
 */
async function writeToClipboard(value: string): Promise<void> {
  if (window.isSecureContext && navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return;
  }

  let copied = false;
  const handleCopy = (event: ClipboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.clipboardData?.setData("text/plain", value);
    copied = event.clipboardData !== null;
  };

  document.addEventListener("copy", handleCopy, true);
  try {
    document.execCommand("copy");
  } finally {
    document.removeEventListener("copy", handleCopy, true);
  }

  if (!copied) {
    throw new Error("Copy is not available in this browser");
  }
}

export function useCopyToClipboard(resetDelayMs = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        globalThis.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (value: string, key = "default"): Promise<boolean> => {
      try {
        await writeToClipboard(value);
        setCopiedKey(key);

        if (timerRef.current !== null) {
          globalThis.clearTimeout(timerRef.current);
        }
        timerRef.current = globalThis.setTimeout(() => {
          setCopiedKey(null);
          timerRef.current = null;
        }, resetDelayMs);

        return true;
      } catch {
        return false;
      }
    },
    [resetDelayMs],
  );

  return { copiedKey, copy };
}
