import type { ReactNode } from "react";

export interface HeadingProps {
  readonly children: ReactNode;
  readonly level?: 1 | 2 | 3 | undefined;
  /** Visual size, independent of document outline. Defaults from level. */
  readonly size?: "display" | "heading" | "title" | undefined;
  readonly id?: string | undefined;
}

const SIZE_FOR_LEVEL = { 1: "heading", 2: "title", 3: "title" } as const;

export function Heading({ children, level = 1, size, id }: HeadingProps) {
  const shared = { id, className: "q9-heading", "data-size": size ?? SIZE_FOR_LEVEL[level] };
  if (level === 2) return <h2 {...shared}>{children}</h2>;
  if (level === 3) return <h3 {...shared}>{children}</h3>;
  return <h1 {...shared}>{children}</h1>;
}

export interface TextProps {
  readonly children: ReactNode;
  readonly tone?: "default" | "muted" | "subtle" | "danger" | "success" | undefined;
  readonly size?: "body" | "small" | "caption" | undefined;
  readonly weight?: "regular" | "medium" | undefined;
  /** Monospace with tabular figures, for ids, codes, and numbers. Always laid out LTR. */
  readonly mono?: boolean | undefined;
  /** Renders a span for use inside a line instead of its own paragraph. */
  readonly inline?: boolean | undefined;
}

export function Text({
  children,
  tone = "default",
  size = "body",
  weight = "regular",
  mono = false,
  inline = false,
}: TextProps) {
  const shared = {
    className: "q9-text",
    "data-tone": tone,
    "data-size": size,
    "data-weight": weight,
    "data-mono": mono ? "" : undefined,
    dir: mono ? "ltr" : undefined,
  };
  if (inline) return <span {...shared}>{children}</span>;
  return <p {...shared}>{children}</p>;
}
