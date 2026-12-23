"use client";

import { cn } from "@/lib/utils";
import { DOCS_SECTIONS } from "../content/docs.sections";
import { useActiveSection } from "../hooks/useActiveSection";

function SectionLinks({ activeId }: { activeId: string | undefined }) {
  return (
    <ul className="space-y-0.5">
      {DOCS_SECTIONS.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            aria-current={activeId === section.id ? "location" : undefined}
            className={cn(
              "block rounded-md px-3 py-1.5 text-sm transition-colors",
              activeId === section.id
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function DocsNav() {
  const activeId = useActiveSection(DOCS_SECTIONS);

  return (
    <>
      <nav
        aria-label="On this page"
        className="sticky top-24 hidden max-h-[calc(100vh-7rem)] self-start overflow-y-auto lg:block"
      >
        <p className="px-3 pb-2 text-sm font-semibold">On this page</p>
        <SectionLinks activeId={activeId} />
      </nav>
      <details className="rounded-lg border border-border lg:hidden">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
          On this page
        </summary>
        <nav aria-label="On this page" className="px-1 pb-3">
          <SectionLinks activeId={activeId} />
        </nav>
      </details>
    </>
  );
}
