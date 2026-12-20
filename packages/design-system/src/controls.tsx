import { Button as ButtonControl } from "@ui-sdk/react/button";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { Spinner } from "./feedback.tsx";

export type ButtonTone = "default" | "primary" | "accent" | "danger" | "ghost";
export type ControlSize = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<ComponentProps<"button">, "className" | "style"> {
  readonly tone?: ButtonTone | undefined;
  readonly size?: ControlSize | undefined;
  /** Shows an inline spinner and swallows clicks (and implicit form submits) until it clears. */
  readonly loading?: boolean | undefined;
  /** Leading glyph; replaced by the spinner while loading. */
  readonly icon?: ReactNode;
}

interface Pressable {
  onClick(event: MouseEvent<HTMLElement>): unknown;
}

/**
 * UI SDK keeps a failed handler's error in the button's own state, so this hands it to the page's
 * error reporting too.
 */
const reportFailures =
  (pressable: Pressable) =>
  (event: MouseEvent<HTMLElement>): unknown => {
    try {
      const running = pressable.onClick(event);
      if (running instanceof Promise) running.catch(reportError);
      return running;
    } catch (error) {
      reportError(error);
      throw error;
    }
  };

const pressProps = (onClick: ButtonProps["onClick"]) =>
  onClick === undefined ? {} : { onClick: reportFailures({ onClick }) };

export function Button({
  tone = "default",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  icon,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const busy = loading ? { "aria-busy": true, "data-loading": "" } : {};
  const leading = loading ? (
    <span className="q9-button-spinner">
      <Spinner />
    </span>
  ) : (
    icon
  );
  return (
    <ButtonControl
      {...props}
      {...busy}
      {...pressProps(onClick)}
      type={type}
      disabled={disabled || loading}
      focusableWhenDisabled={!disabled}
      pendingAnnouncement=""
      className="q9-button"
      data-tone={tone}
      data-size={size}
    >
      {leading}
      {children}
    </ButtonControl>
  );
}

export interface IconButtonProps extends Omit<
  ComponentProps<"button">,
  "className" | "style" | "type"
> {
  readonly "aria-label": string;
  readonly tone?: "ghost" | "outline" | undefined;
  readonly size?: "sm" | "md" | undefined;
}

/** Square glyph-only button. Always labelled; 44px hit area on coarse pointers. */
export function IconButton({
  tone = "ghost",
  size = "md",
  disabled = false,
  onClick,
  ...props
}: IconButtonProps) {
  return (
    <ButtonControl
      {...props}
      {...pressProps(onClick)}
      type="button"
      disabled={disabled}
      pendingAnnouncement=""
      className="q9-icon-button"
      data-tone={tone}
      data-size={size}
    />
  );
}
