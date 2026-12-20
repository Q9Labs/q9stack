import { Avatar as AvatarRoot, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar";
import { Separator as SeparatorLine } from "@ui-sdk/react/separator";
import type { ReactNode } from "react";

export type StatusTone = "neutral" | "accent" | "success" | "warning" | "danger";

/** Badges mark exceptions (a count, a status that needs attention), never normal states. */
export function Badge({
  children,
  tone = "neutral",
}: {
  readonly children: ReactNode;
  readonly tone?: StatusTone | undefined;
}) {
  return (
    <span className="q9-badge" data-tone={tone}>
      {children}
    </span>
  );
}

export interface AlertProps {
  readonly children: ReactNode;
  readonly title?: string | undefined;
  readonly tone?: StatusTone | undefined;
}

/** Inline, persistent feedback that belongs to a place on the page. Danger alerts announce. */
export function Alert({ children, title, tone = "neutral" }: AlertProps) {
  const heading = title === undefined ? null : <strong className="q9-alert-title">{title}</strong>;
  return (
    <div className="q9-alert" data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      <span className="q9-alert-dot" aria-hidden="true" />
      <div className="q9-alert-body">
        {heading}
        <div>{children}</div>
      </div>
    </div>
  );
}

/** Decorative unless labelled; a labelled spinner is a live status output. */
export function Spinner({
  "aria-label": label,
  size = "md",
}: {
  readonly "aria-label"?: string | undefined;
  readonly size?: "md" | "lg" | undefined;
}) {
  if (label === undefined) {
    return <span className="q9-spinner" data-size={size} aria-hidden="true" />;
  }
  return <output className="q9-spinner" data-size={size} aria-label={label} />;
}

/** Content-shaped placeholder. Consecutive text lines space themselves and the last one shortens. */
export function Skeleton({ shape = "text" }: { readonly shape?: "text" | "block" | "circle" }) {
  return <span className="q9-skeleton" data-shape={shape} aria-hidden="true" />;
}

const INITIALS_LIMIT = 2;

/** First letter of the first two words, so "Hasan Ali" reads "HA" and a single name reads one letter. */
export const initialsFor = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter((word) => word !== "")
    .slice(0, INITIALS_LIMIT)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase();

export interface AvatarProps {
  readonly name: string;
  readonly src?: string | undefined;
  readonly size?: "sm" | "md" | "lg" | undefined;
}

/** Decorative: always pair it with the visible name it stands for. */
export function Avatar({ name, src, size = "md" }: AvatarProps) {
  const image =
    src === undefined ? null : <AvatarImage className="q9-avatar-image" src={src} alt="" />;
  return (
    <AvatarRoot className="q9-avatar" data-size={size} aria-hidden="true">
      {image}
      <AvatarFallback>{initialsFor(name)}</AvatarFallback>
    </AvatarRoot>
  );
}

export function Separator({
  orientation = "horizontal",
}: {
  readonly orientation?: "horizontal" | "vertical" | undefined;
}) {
  return <SeparatorLine className="q9-separator" orientation={orientation} />;
}

export function Kbd({ children }: { readonly children: ReactNode }) {
  return <kbd className="q9-kbd">{children}</kbd>;
}
