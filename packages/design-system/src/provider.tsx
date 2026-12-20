import {
  createToaster,
  Toast,
  ToastAction as ToastActionButton,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Button, IconButton } from "./controls.tsx";
import { CloseGlyph } from "./icons.tsx";

const TOAST_TIMEOUT_MS = 5000;
const TOAST_LIMIT = 3;

export type ToastTone = "neutral" | "success" | "warning" | "danger";

export interface ToastAction {
  readonly label: string;
  readonly onAction: () => void;
}

export interface ToastOptions {
  readonly title: string;
  readonly description?: string | undefined;
  readonly tone?: ToastTone | undefined;
  /** Usually Undo. Prefer an Undo toast over a confirmation dialog for reversible actions. */
  readonly action?: ToastAction | undefined;
  /** Milliseconds on screen, 5 seconds by default. 0 keeps the toast until it is dismissed. */
  readonly timeout?: number | undefined;
}

const TOAST_TYPES = {
  neutral: "default",
  success: "success",
  warning: "warning",
  danger: "error",
} as const;

/** Maps design-system toast options onto the ui-sdk toaster's shape. */
export const toasterOptions = ({ title, description, tone, action, timeout }: ToastOptions) => ({
  title,
  type: TOAST_TYPES[tone ?? "neutral"],
  ...(description === undefined ? {} : { description }),
  ...(timeout === undefined ? {} : { duration: timeout === 0 ? Infinity : timeout }),
  ...(action === undefined
    ? {}
    : {
        action: {
          label: action.label,
          onAction: () => {
            action.onAction();
          },
        },
      }),
});

const createAppToaster = () => createToaster({ duration: TOAST_TIMEOUT_MS });

const ToasterContext = createContext<ReturnType<typeof createAppToaster> | null>(null);

export interface ToastHandle {
  readonly show: (options: ToastOptions) => string;
  readonly dismiss: (id: string) => void;
}

/** Non-blocking feedback. Must be used under DesignSystemProvider. */
export const useToast = (): ToastHandle => {
  const toaster = useContext(ToasterContext);
  if (toaster === null) throw new Error("useToast must be used under DesignSystemProvider");
  return {
    show: (options) => toaster(toasterOptions(options)),
    dismiss: (id) => {
      toaster.dismiss(id);
    },
  };
};

export interface DesignSystemProviderProps {
  /** Reading direction of the toasts. Every other primitive follows the page's `dir`. */
  readonly direction: "ltr" | "rtl";
  /** Accessible name for every toast's dismiss button, from the app's copy catalog. */
  readonly toastCloseLabel: string;
  readonly children: ReactNode;
}

/** Mount once at the root: owns the toast queue and the region that shows it. */
export function DesignSystemProvider({
  direction,
  toastCloseLabel,
  children,
}: DesignSystemProviderProps) {
  const [toaster] = useState(createAppToaster);
  return (
    <ToasterContext.Provider value={toaster}>
      {children}
      <ToastRegion
        toaster={toaster}
        side="bottom"
        align="end"
        maxVisible={TOAST_LIMIT}
        dir={direction}
        className="q9-toast-region"
      >
        {() => (
          <Toast className="q9-toast">
            <span className="q9-toast-dot" aria-hidden="true" />
            <div className="q9-toast-content">
              <ToastTitle className="q9-toast-title" />
              <ToastDescription className="q9-toast-description" />
            </div>
            <div className="q9-toast-actions">
              <ToastActionButton render={<Button size="sm" tone="ghost" />} />
              <ToastClose render={<IconButton aria-label={toastCloseLabel} size="sm" />}>
                <CloseGlyph />
              </ToastClose>
            </div>
          </Toast>
        )}
      </ToastRegion>
    </ToasterContext.Provider>
  );
}
