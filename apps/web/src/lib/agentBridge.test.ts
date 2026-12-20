// @vitest-environment jsdom
import { Button } from "@q9stack/design-system";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { mountAgentBridge } from "./agentBridge.ts";

const setGate = (gate: { readonly dev: boolean; readonly flag: string | undefined }) => {
  vi.stubEnv("DEV", gate.dev);
  vi.stubEnv("VITE_AGENT_BRIDGE", gate.flag);
};

describe("mountAgentBridge", () => {
  let host: HTMLElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    setGate({ dev: true, flag: "true" });
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    window.__q9Agent?.disconnect();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const press = (ref: string) =>
    act(async () => window.__q9Agent?.act({ steps: [{ ref, action: "press" }] }));

  it.each([
    { dev: true, flag: undefined },
    { dev: true, flag: "false" },
    { dev: true, flag: "1" },
    { dev: false, flag: "true" },
  ])("stays off when DEV is $dev and the flag is $flag", (gate) => {
    setGate(gate);
    mountAgentBridge();
    expect(window.__q9Agent).toBeUndefined();
  });

  it("keeps the first handle when mounted again, and leaves nothing after disconnect", () => {
    mountAgentBridge();
    const first = window.__q9Agent;
    mountAgentBridge();
    expect(first).toBeDefined();
    expect(window.__q9Agent).toBe(first);
    first?.disconnect();
    expect(window).not.toHaveProperty("__q9Agent");
  });

  it("presses ordinary buttons but refuses one that needs a person", async () => {
    const pressed: Array<string> = [];
    mountAgentBridge();
    await act(async () =>
      root.render([
        createElement(Button, { key: "save", onClick: () => pressed.push("save") }, "Save"),
        createElement(
          "div",
          { key: "delete", "data-agent-confirm": "Deletes the workspace" },
          createElement(Button, { onClick: () => pressed.push("delete") }, "Delete"),
        ),
      ]),
    );
    expect(await press("Save")).toMatchObject({ ok: true });
    expect(await press("Delete")).toMatchObject({ ok: false });
    expect(pressed).toStrictEqual(["save"]);
  });
});
