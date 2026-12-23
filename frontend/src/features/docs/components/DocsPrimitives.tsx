import type { ReactNode } from "react";

export function DocsSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 space-y-4 border-t border-border pt-10 first:border-t-0 first:pt-0"
    >
      <h2
        id={`${id}-title`}
        className="text-xl font-semibold tracking-tight sm:text-2xl"
      >
        <a href={`#${id}`} className="hover:underline underline-offset-4">
          {title}
        </a>
      </h2>
      {children}
    </section>
  );
}

export function DocsHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-3 text-base font-semibold">{children}</h3>;
}

export function DocsText({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[70ch] text-[15px] leading-7 text-foreground/85">
      {children}
    </p>
  );
}

export function DocsList({
  children,
  ordered = false,
}: {
  children: ReactNode;
  ordered?: boolean;
}) {
  const className =
    "max-w-[70ch] space-y-2 pl-5 text-[15px] leading-7 text-foreground/85";
  return ordered ? (
    <ol className={`${className} list-decimal`}>{children}</ol>
  ) : (
    <ul className={`${className} list-disc`}>{children}</ul>
  );
}

export function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] break-words">
      {children}
    </code>
  );
}

export function DocsNote({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="note"
      className="max-w-[74ch] rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm leading-6"
    >
      <p className="font-semibold">{title}</p>
      <div className="text-foreground/85">{children}</div>
    </div>
  );
}

export function DocsTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-2.5 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-border align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-3 leading-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
