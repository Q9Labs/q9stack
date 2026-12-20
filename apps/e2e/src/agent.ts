import type { Browser } from "@e2e-dev/web";

/** The part of `window.__q9Agent` that journeys use. `apps/web` mounts it. */
interface AgentHandle {
  readonly snapshot: () => ReadonlyArray<{
    readonly ref: string;
    readonly component: string;
    readonly label?: string;
    readonly value?: unknown;
    readonly actions: ReadonlyArray<string>;
  }>;
  readonly act: (input: {
    readonly steps: ReadonlyArray<{
      readonly ref: string;
      readonly action: string;
      readonly args: ReadonlyArray<string>;
    }>;
  }) => Promise<{ readonly ok: boolean; readonly error?: { readonly message: string } }>;
}

declare global {
  interface Window {
    __q9Agent?: AgentHandle;
  }
}

const readControls = async (browser: Browser) => {
  const controls = await browser.evaluate(
    () =>
      window.__q9Agent?.snapshot().map(({ ref, component, label, value, actions }) => ({
        ref,
        component,
        label: label ?? "",
        value: typeof value === "string" ? value : null,
        actions: [...actions],
      })) ?? null,
  );
  if (controls === null) {
    throw new Error(
      "window.__q9Agent is missing. Start the web app with `VITE_AGENT_BRIDGE=true bun run dev`.",
    );
  }
  return controls;
};

/** Reads and operates the page through the UI SDK agent bridge, by component and label. */
export const agentFor = (browser: Browser) => {
  const find = async (component: string, label: string) => {
    const controls = await readControls(browser);
    const matches = controls.filter(
      (control) => control.component === component && control.label === label,
    );
    const [match] = matches;
    if (match === undefined || matches.length > 1) {
      const listed = controls.map((control) => `${control.component} "${control.label}"`);
      throw new Error(
        `Expected one ${component} "${label}", found ${matches.length}. The page has: ${listed.join(", ") || "no controls"}.`,
      );
    }
    return match;
  };

  const run = async (component: string, label: string, action: string, args: Array<string>) => {
    const { ref, actions } = await find(component, label);
    if (!actions.includes(action)) {
      throw new Error(
        `${component} "${label}" has no "${action}" action. It offers: ${actions.join(", ") || "none"}.`,
      );
    }
    const failure = await browser.evaluate(
      async (step: { ref: string; action: string; args: Array<string> }) => {
        const outcome = await window.__q9Agent?.act({ steps: [step] });
        if (outcome === undefined) return "the bridge left the page";
        return outcome.ok ? null : (outcome.error?.message ?? "no reason given");
      },
      { ref, action, args },
    );
    if (failure !== null) {
      throw new Error(`"${action}" on ${component} "${label}" failed: ${failure}`);
    }
  };

  return {
    find,
    press: (label: string) => run("button", label, "press", []),
    fill: (label: string, value: string) => run("input", label, "setValue", [value]),
  };
};
