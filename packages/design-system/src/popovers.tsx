import {
  Menu as MenuRoot,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Popover as PopoverRoot,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Tabs as TabsRoot, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { Tooltip as TooltipRoot, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ReactElement, ReactNode } from "react";

const POPUP_OFFSET = 6;
const TOOLTIP_DELAY_MS = 400;

export interface PopoverProps {
  /** The element that opens the popover, usually a Button or IconButton. */
  readonly trigger: ReactElement;
  readonly children: ReactNode;
  readonly title?: string | undefined;
}

/** Non-modal surface for a few secondary controls that keep the page visible behind them. */
export function Popover({ trigger, title, children }: PopoverProps) {
  const heading =
    title === undefined ? null : <PopoverTitle className="q9-popover-title">{title}</PopoverTitle>;
  return (
    <PopoverRoot>
      <PopoverTrigger render={trigger} />
      <PopoverContent className="q9-popover" sideOffset={POPUP_OFFSET} align="start">
        {heading}
        {children}
      </PopoverContent>
    </PopoverRoot>
  );
}

export interface MenuAction {
  readonly id: string;
  readonly label: string;
  readonly onSelect: () => void;
  readonly tone?: "default" | "danger" | undefined;
  readonly disabled?: boolean | undefined;
  /** Draws a hairline above this action to start a new group. */
  readonly separated?: boolean | undefined;
}

export interface MenuProps {
  readonly trigger: ReactElement;
  readonly actions: ReadonlyArray<MenuAction>;
}

export function Menu({ trigger, actions }: MenuProps) {
  return (
    <MenuRoot>
      <MenuTrigger render={trigger} />
      <MenuContent className="q9-menu" sideOffset={POPUP_OFFSET} align="end">
        {actions.map((action) => (
          <MenuEntry key={action.id} action={action} />
        ))}
      </MenuContent>
    </MenuRoot>
  );
}

function MenuEntry({ action }: { readonly action: MenuAction }) {
  const menuItem = (
    <MenuItem
      className="q9-menu-item"
      value={action.id}
      destructive={action.tone === "danger"}
      disabled={action.disabled ?? false}
      onSelect={() => {
        action.onSelect();
      }}
    >
      {action.label}
    </MenuItem>
  );
  if (action.separated !== true) return menuItem;
  return (
    <>
      <MenuSeparator className="q9-menu-separator" />
      {menuItem}
    </>
  );
}

export interface TooltipProps {
  readonly content: string;
  /** A single focusable element; the tooltip attaches to it instead of wrapping it. */
  readonly children: ReactElement;
}

/** Hover and focus hint. Once one is open, its neighbours open without the delay. */
export function Tooltip({ content, children }: TooltipProps) {
  return (
    <TooltipRoot delay={TOOLTIP_DELAY_MS}>
      <TooltipTrigger render={children} />
      <TooltipContent className="q9-tooltip" sideOffset={POPUP_OFFSET}>
        {content}
      </TooltipContent>
    </TooltipRoot>
  );
}

export interface TabItem {
  readonly value: string;
  readonly label: string;
  readonly content: ReactNode;
}

export interface TabsProps {
  readonly items: ReadonlyArray<TabItem>;
  readonly defaultValue: string;
  readonly "aria-label"?: string | undefined;
}

export function Tabs({ items, defaultValue, "aria-label": label }: TabsProps) {
  return (
    <TabsRoot className="q9-tabs" defaultValue={defaultValue}>
      <TabsList className="q9-tabs-list" aria-label={label}>
        {items.map((tab) => (
          <TabsTab key={tab.value} value={tab.value} className="q9-tabs-tab">
            {tab.label}
          </TabsTab>
        ))}
      </TabsList>
      {items.map((tab) => (
        <TabsPanel key={tab.value} value={tab.value} className="q9-tabs-panel">
          {tab.content}
        </TabsPanel>
      ))}
    </TabsRoot>
  );
}
