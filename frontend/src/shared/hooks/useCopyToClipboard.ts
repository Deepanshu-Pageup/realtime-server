"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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
        await navigator.clipboard.writeText(value);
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
