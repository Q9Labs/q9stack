import { renderElement } from "@ui-sdk/react/primitive";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { Heading, Text } from "./typography.tsx";

export interface AppShellProps {
  readonly sidebar: ReactNode;
  readonly topbar: ReactNode;
  readonly children: ReactNode;
  readonly width?: SurfaceWidth | undefined;
}

/** Sidebar, sticky topbar, and a centred content column. The sidebar folds into a top strip on phones. */
export function AppShell({ sidebar, topbar, children, width = "default" }: AppShellProps) {
  return (
    <div className="q9-shell">
      <aside className="q9-shell-sidebar">{sidebar}</aside>
      <div className="q9-shell-body">
        <header className="q9-shell-topbar">{topbar}</header>
        <main className="q9-shell-main">
          <div className="q9-container" data-width={width}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export function Nav({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <nav className="q9-nav" aria-label={label}>
      {children}
    </nav>
  );
}

interface NavItemBase extends Omit<ComponentProps<"a">, "className" | "style" | "href"> {
  /** Marks the current page. Leave it out when the router's link marks itself while active. */
  readonly current?: boolean | undefined;
  readonly icon?: ReactNode;
}

interface NavItemAnchor extends NavItemBase {
  readonly href: string;
  readonly render?: undefined;
}

interface NavItemRouterLink extends NavItemBase {
  readonly href?: undefined;
  /** The router's link element, such as `<Link to="/members" />`, to navigate without a reload. */
  readonly render: ReactElement;
}

export type NavItemProps = NavItemAnchor | NavItemRouterLink;

export function NavItem({ current = false, icon, children, render, ...props }: NavItemProps) {
  const anchor = {
    ...props,
    className: "q9-nav-item",
    "aria-current": current ? "page" : undefined,
    children: (
      <>
        {icon}
        {children}
      </>
    ),
  };
  return renderElement("a", anchor, render);
}

export type SurfaceWidth = "narrow" | "default" | "wide";

/** A full page without app chrome (sign in, onboarding, a standalone form). */
export function Surface({
  children,
  width = "default",
}: {
  readonly children: ReactNode;
  readonly width?: SurfaceWidth | undefined;
}) {
  return (
    <main className="q9-surface">
      <div className="q9-container" data-width={width}>
        {children}
      </div>
    </main>
  );
}

export function Stack({
  children,
  gap = "md",
}: {
  readonly children: ReactNode;
  readonly gap?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
}) {
  return (
    <div className="q9-stack" data-gap={gap}>
      {children}
    </div>
  );
}

export function Row({
  children,
  justify = "start",
  gap = "sm",
}: {
  readonly children: ReactNode;
  readonly justify?: "start" | "between" | "end" | undefined;
  readonly gap?: "sm" | "md" | undefined;
}) {
  return (
    <div className="q9-row" data-justify={justify} data-gap={gap}>
      {children}
    </div>
  );
}

/** One surface per group. Never nest cards, and never wrap a whole single-form page in one. */
export function Card({ children }: { readonly children: ReactNode }) {
  return <section className="q9-card">{children}</section>;
}

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: ReactNode;
  readonly action?: ReactNode;
}

/** The real welcome screen: what belongs here, and the one action that starts it. */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="q9-empty">
      {icon === undefined ? null : <span className="q9-empty-icon">{icon}</span>}
      <Heading level={2}>{title}</Heading>
      <Text tone="muted">{description}</Text>
      {action === undefined ? null : <div className="q9-empty-action">{action}</div>}
    </div>
  );
}
