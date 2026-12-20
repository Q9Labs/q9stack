import { definePrimitive, elements } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";

interface NativeSelectOptions {
  /** The value the app controls, so the mirrored one follows it between events. */
  readonly controlledValue?: string;
}

const nativeSelect = definePrimitive({
  name: "select",
  options: { controlledValue: "string" },
  state: ({ controlledValue }: NativeSelectOptions) => ({ value: controlledValue ?? "" }),
  sync: ({ controlledValue }) => (controlledValue === undefined ? {} : { value: controlledValue }),
  api: (context) => {
    const mounted = () =>
      elements(context, "root")
        .map((part) => part.el)
        .find((element) => element instanceof HTMLSelectElement);
    const mirrorValue = () => {
      const select = mounted();
      if (select !== undefined) context.store.set({ value: select.value });
    };
    return {
      mirrorValue,
      options: () => Array.from(mounted()?.options ?? []),
      setValue: (value: string) => {
        const select = mounted();
        if (select === undefined) return;
        select.value = value;
        // The events a person's choice fires, so `onChange` and the form hear an agent's choice too.
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      bind: (element, { api }) => {
        api.mirrorValue();
        // React puts back a value its app refused, and a form resets, only after the event ends.
        const mirrorLater = () => setTimeout(api.mirrorValue);
        element.addEventListener("change", mirrorLater);
        element.ownerDocument.addEventListener("reset", mirrorLater);
        return () => {
          element.removeEventListener("change", mirrorLater);
          element.ownerDocument.removeEventListener("reset", mirrorLater);
        };
      },
    }),
  }),
  agent: {
    actions: ["setValue"],
    closed: true,
    items: (api) => api.options().map(({ value, label, disabled }) => ({ value, label, disabled })),
  },
});

/**
 * A native `<select>` that an agent can read and set. UI SDK's own Select draws its list itself, so
 * it has no platform picker on touch and no native `change` event.
 */
export const { Root: NativeSelect } = createParts(nativeSelect, { root: "select" });
