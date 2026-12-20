import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { initialsFor } from "./feedback.tsx";
import { Button, IconButton } from "./controls.tsx";
import { describedByFor, Field, Input, Select, Textarea, type FieldProps } from "./fields.tsx";
import { NavItem } from "./layout.tsx";
import { toasterOptions } from "./provider.tsx";

describe("Avatar initials", () => {
  it("takes the first letter of the first two words, uppercased", () => {
    expect(initialsFor("hasan ali khan")).toBe("HA");
    expect(initialsFor("  Mona  ")).toBe("M");
  });

  it("keeps Arabic names readable and never returns undefined fragments", () => {
    expect(initialsFor("منى سالم")).toBe("مس");
    expect(initialsFor("")).toBe("");
  });
});

describe("Field descriptions", () => {
  it("points the control at the error while one is shown, otherwise at the hint", () => {
    expect(describedByFor("slug", "Lowercase only", "Too short")).toBe("slug-error");
    expect(describedByFor("slug", "Lowercase only", undefined)).toBe("slug-hint");
    expect(describedByFor("slug", undefined, undefined)).toBeUndefined();
  });
});

describe("Form control markup", () => {
  it("keeps a loading submit button focusable while it reports busy and unavailable", () => {
    const markup = renderToStaticMarkup(
      createElement(Button, { type: "submit", loading: true }, "Save"),
    );
    expect(markup).toContain('type="submit"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).not.toContain(' disabled=""');
  });

  it("natively disables a disabled button and leaves a ready one free of state attributes", () => {
    const disabled = createElement(IconButton, { "aria-label": "Close", disabled: true });
    expect(renderToStaticMarkup(disabled)).toContain(' disabled=""');
    const ready = renderToStaticMarkup(createElement(Button, {}, "Save"));
    expect(ready).toContain('type="button"');
    expect(ready).not.toMatch(/disabled|aria-busy/);
  });

  it.each([
    { tag: "input", control: createElement(Input, { defaultValue: 3 }) },
    { tag: "textarea", control: createElement(Textarea, { defaultValue: "3" }) },
    {
      tag: "select",
      control: createElement(Select, { options: [{ value: "3", label: "Three" }] }),
    },
  ])("labels, describes, and invalidates a native $tag from its Field", ({ tag, control }) => {
    const props: FieldProps = { id: "seats", label: "Seats", error: "Too few", children: control };
    const markup = renderToStaticMarkup(createElement(Field, props));
    const element = new RegExp(`<${tag}[^>]*>`).exec(markup)?.[0];
    expect(markup).toContain('for="seats"');
    expect(element).toContain('id="seats"');
    expect(element).toContain('aria-describedby="seats-error"');
    expect(element).toContain('aria-invalid="true"');
  });
});

describe("Toasts", () => {
  it("passes an undo action through and defaults the tone", () => {
    let undone = 0;
    const options = toasterOptions({
      title: "Member removed",
      action: {
        label: "Undo",
        onAction: () => {
          undone += 1;
        },
      },
    });
    options.action?.onAction();
    expect(options.type).toBe("default");
    expect(options.action?.label).toBe("Undo");
    expect(undone).toBe(1);
  });

  it("announces danger as an error and omits the action when there is nothing to undo", () => {
    expect(toasterOptions({ title: "Saved", tone: "danger" })).toStrictEqual({
      title: "Saved",
      type: "error",
    });
  });

  it("keeps a toast with a zero timeout until it is dismissed", () => {
    expect(toasterOptions({ title: "Offline", timeout: 0 }).duration).toBe(Infinity);
    expect(toasterOptions({ title: "Saved", timeout: 800 }).duration).toBe(800);
  });
});

describe("NavItem", () => {
  it("renders a plain anchor from href", () => {
    expect(
      renderToStaticMarkup(createElement(NavItem, { href: "/members", current: true }, "Members")),
    ).toBe('<a href="/members" class="q9-nav-item" aria-current="page">Members</a>');
  });

  it("renders the router's link with the nav styling, current state, and content", () => {
    const RouterLink = ({ to, ...props }: { readonly to: string }) =>
      createElement("a", { ...props, href: to, "data-router": "" });
    const markup = renderToStaticMarkup(
      createElement(
        NavItem,
        { render: createElement(RouterLink, { to: "/members" }), current: true },
        "Members",
      ),
    );
    expect(markup).toContain('href="/members"');
    expect(markup).toContain("data-router");
    expect(markup).toContain('class="q9-nav-item"');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain(">Members</a>");
  });
});
