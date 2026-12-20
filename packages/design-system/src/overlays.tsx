import {
  AlertDialog as AlertDialogRoot,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import {
  Dialog as DialogRoot,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Drawer as DrawerRoot,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import type { ReactNode } from "react";
import { Button, IconButton } from "./controls.tsx";
import { CloseGlyph } from "./icons.tsx";

/** The drawer moves on a spring instead of a CSS transition; this keeps it inside the 300ms budget. */
const DRAWER_PHYSICS = { response: 0.2 };

interface OverlayBase {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description?: string | undefined;
  readonly children?: ReactNode;
  /** Footer buttons, primary last so it lands at the inline end. */
  readonly actions?: ReactNode;
}

export interface DialogProps extends OverlayBase {
  readonly closeLabel: string;
}

/** For confirmation or a few tightly scoped fields. Anything that needs context visible belongs in a Drawer. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  children,
  actions,
}: DialogProps) {
  const describe =
    description === undefined ? null : (
      <DialogDescription className="q9-dialog-description">{description}</DialogDescription>
    );
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="q9-backdrop" />
      <DialogContent className="q9-dialog">
        <div className="q9-dialog-header">
          <div className="q9-dialog-heading">
            <DialogTitle className="q9-dialog-title">{title}</DialogTitle>
            {describe}
          </div>
          <span className="q9-dialog-close">
            <DialogClose render={<IconButton aria-label={closeLabel} size="sm" />}>
              <CloseGlyph />
            </DialogClose>
          </span>
        </div>
        {children}
        {actions === undefined ? null : <div className="q9-dialog-footer">{actions}</div>}
      </DialogContent>
    </DialogRoot>
  );
}

export interface AlertDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description: string;
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
  readonly loading?: boolean | undefined;
}

/** Only for irreversible, high-stakes actions. Prefer an Undo toast for everything else. */
export function AlertDialog({
  open,
  onOpenChange,
  title,
  description,
  cancelLabel,
  confirmLabel,
  onConfirm,
  loading = false,
}: AlertDialogProps) {
  return (
    <AlertDialogRoot open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop className="q9-backdrop" />
      <AlertDialogContent className="q9-dialog">
        <div className="q9-dialog-heading">
          <AlertDialogTitle className="q9-dialog-title">{title}</AlertDialogTitle>
          <AlertDialogDescription className="q9-dialog-description">
            {description}
          </AlertDialogDescription>
        </div>
        <div className="q9-dialog-footer">
          <AlertDialogClose render={<Button />}>{cancelLabel}</AlertDialogClose>
          <Button tone="danger" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialogRoot>
  );
}

export interface DrawerProps extends OverlayBase {
  readonly closeLabel: string;
}

/** Slides in from the inline end (right in LTR, left in RTL) and swipes back out the same way. */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  children,
  actions,
}: DrawerProps) {
  const describe =
    description === undefined ? null : (
      <DrawerDescription className="q9-dialog-description">{description}</DrawerDescription>
    );
  return (
    <DrawerRoot open={open} onOpenChange={onOpenChange} side="end" physics={DRAWER_PHYSICS}>
      <DrawerBackdrop className="q9-drawer-backdrop" />
      <DrawerContent className="q9-drawer">
        <div className="q9-drawer-header">
          <div className="q9-dialog-heading">
            <DrawerTitle className="q9-dialog-title">{title}</DrawerTitle>
            {describe}
          </div>
          <DrawerClose render={<IconButton aria-label={closeLabel} size="sm" />}>
            <CloseGlyph />
          </DrawerClose>
        </div>
        <div className="q9-drawer-body">{children}</div>
        {actions === undefined ? null : <div className="q9-drawer-footer">{actions}</div>}
      </DrawerContent>
    </DrawerRoot>
  );
}
