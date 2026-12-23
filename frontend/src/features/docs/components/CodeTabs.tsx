"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { CodeSample } from "../types/docs.types";
import { CodeBlock } from "./CodeBlock";

interface CodeTabsProps {
  label: string;
  samples: CodeSample[];
}

export function CodeTabs({ label, samples }: CodeTabsProps) {
  return (
    <Tabs.Root defaultValue={samples[0]?.id} className="space-y-2">
      <Tabs.List
        aria-label={label}
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {samples.map((sample) => (
          <Tabs.Tab
            key={sample.id}
            value={sample.id}
            className="shrink-0 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:border-foreground aria-selected:text-foreground"
          >
            {sample.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {samples.map((sample) => (
        <Tabs.Panel key={sample.id} value={sample.id}>
          <CodeBlock
            code={sample.code}
            {...(sample.filename ? { filename: sample.filename } : {})}
          />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
