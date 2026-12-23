"use client";

import { Check, Copy } from "lucide-react";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";

interface CodeBlockProps {
  code: string;
  filename?: string;
}

export function CodeBlock({ code, filename }: CodeBlockProps) {
  const { copiedKey, copy } = useCopyToClipboard();
  const copied = copiedKey !== null;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-border pl-4 pr-1.5">
        <span className="truncate font-mono text-xs text-muted-foreground">
          {filename}
        </span>
        <button
          type="button"
          onClick={() => void copy(code)}
          aria-label={copied ? "Copied" : "Copy code"}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre
        tabIndex={0}
        className="overflow-x-auto p-4 font-mono text-[13px] leading-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
