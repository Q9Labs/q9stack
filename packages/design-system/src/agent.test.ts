// @vitest-environment jsdom
import { act, createElement, Fragment, useState, type FormEvent, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { connectAgentBridge } from "./agent.ts";
import { Button } from "./controls.tsx";
import { Field, Input, Select, Textarea, type FieldProps } from "./fields.tsx";

interface RegisteredTool {
  readonly name: string;
  readonly execute: (input: unknown) => Promise<unknown>;
}

const browserWithWebMcp = () => {
  const tools = new Map<string, RegisteredTool>();
  const registerTool = async (tool: RegisteredTool, { signal }: { signal: AbortSignal }) => {
    tools.set(tool.name, tool);
    signal.addEventListener("abort", () => tools.delete(tool.name));
  };
  vi.stubGlobal("document", { modelContext: { registerTool } });
  return tools;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Agent bridge", () => {
  it("offers its tools to a WebMCP browser until they are unregistered", async () => {
    const tools = browserWithWebMcp();
    const { unregisterTools } = connectAgentBridge({ allow: () => true });
    expect([...tools.keys()].toSorted()).toStrictEqual(["act", "query", "snapshot"]);
    expect(await tools.get("snapshot")?.execute({})).toStrictEqual([]);
    unregisterTools();
    expect(tools.size).toBe(0);
  });

  it("works without WebMCP and refuses a step on a component that is not there", async () => {
    const { agent } = connectAgentBridge({ allow: () => true });
    const outcome = await agent.act({ steps: [{ ref: "Missing", action: "press" }] });
    expect(outcome.ok).toBe(false);
  });
});

const ROLES = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "owner", label: "Owner", disabled: true },
];

const labelled = (label: string, control: ReactNode) => {
  const props: FieldProps = { label, children: control };
  return createElement(Field, props);
};

function InviteForm({ onInvite }: { readonly onInvite: (invite: object) => void }) {
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [role, setRole] = useState("viewer");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onInvite({ name, bio, role });
  };
  return createElement(
    "form",
    { onSubmit: submit },
    labelled(
      "Name",
      createElement(Input, { value: name, onChange: (event) => setName(event.target.value) }),
    ),
    labelled(
      "Bio",
      createElement(Textarea, { value: bio, onChange: (event) => setBio(event.target.value) }),
    ),
    labelled(
      "Role",
      createElement(Select, {
        options: ROLES,
        value: role,
        onChange: (event) => setRole(event.target.value),
      }),
    ),
    createElement(Button, { type: "submit" }, "Invite"),
  );
}

describe("Agent bridge on form controls", () => {
  let root: Root;
  let host: HTMLElement;
  let agent: ReturnType<typeof connectAgentBridge>["agent"];

  const render = (...nodes: Array<ReactNode>) =>
    act(async () => root.render(createElement(Fragment, {}, ...nodes)));

  const takeStep = (ref: string, action: string, ...args: Array<string>) =>
    act(async () => agent.act({ steps: [{ ref, action, args }] }));

  const entryFor = (label: string) => agent.snapshot().find((entry) => entry.label === label);

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    agent = connectAgentBridge({ allow: () => true }).agent;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it("finds every control by its visible label and never reads a password", async () => {
    await render(
      labelled("Name", createElement(Input, { defaultValue: "Mona" })),
      labelled("Password", createElement(Input, { type: "password", defaultValue: "hunter2" })),
      labelled("Bio", createElement(Textarea, { defaultValue: "Hello" })),
      labelled("Role", createElement(Select, { options: ROLES, defaultValue: "editor" })),
      createElement(Button, {}, "Save"),
    );
    expect(entryFor("Name")).toMatchObject({ component: "input", value: "Mona" });
    expect(entryFor("Bio")).toMatchObject({ component: "textarea", value: "Hello" });
    expect(entryFor("Role")).toMatchObject({ component: "select", value: "editor" });
    expect(entryFor("Save")).toMatchObject({ component: "button", actions: ["press"] });
    expect(entryFor("Password")).toMatchObject({ component: "input" });
    expect(JSON.stringify(agent.snapshot())).not.toContain("hunter2");
  });

  it("fills in and submits a controlled form through the app's own handlers", async () => {
    const invites: Array<object> = [];
    await render(createElement(InviteForm, { onInvite: (invite) => invites.push(invite) }));
    await takeStep("Name", "setValue", "Mona");
    await takeStep("Bio", "setValue", "Designer");
    await takeStep("Role", "setValue", "Editor");
    expect(entryFor("Role")).toMatchObject({ value: "editor" });
    expect(await takeStep("Invite", "press")).toMatchObject({ ok: true });
    expect(invites).toStrictEqual([{ name: "Mona", bio: "Designer", role: "editor" }]);
  });

  it("refuses options and buttons a person could not use either", async () => {
    let presses = 0;
    const onClick = () => {
      presses += 1;
    };
    await render(
      createElement(Select, { "aria-label": "Role", options: ROLES }),
      createElement(Select, { "aria-label": "Off", options: ROLES, disabled: true }),
      createElement(Button, { loading: true, onClick }, "Wait"),
      createElement(Button, { disabled: true, onClick }, "Gone"),
    );
    expect(await takeStep("Role", "setValue", "Owner")).toMatchObject({ ok: false });
    expect(await takeStep("Role", "setValue", "Admin")).toMatchObject({ ok: false });
    expect(await takeStep("Off", "setValue", "Editor")).toMatchObject({ ok: false });
    expect(await takeStep("Wait", "press")).toMatchObject({ ok: false });
    expect(await takeStep("Gone", "press")).toMatchObject({ ok: false });
    expect(entryFor("Role")).toMatchObject({ value: "viewer" });
    expect(presses).toBe(0);
  });

  it("reports the value a select really shows after a refused change and a form reset", async () => {
    const locked = { value: "viewer", onChange: () => undefined };
    await render(
      createElement(
        "form",
        {},
        createElement(Select, { "aria-label": "Locked", options: ROLES, ...locked }),
        createElement(Select, { "aria-label": "Free", options: ROLES, defaultValue: "viewer" }),
      ),
    );
    await takeStep("Locked", "setValue", "editor");
    await takeStep("Free", "setValue", "editor");
    await vi.waitFor(() => expect(entryFor("Free")).toMatchObject({ value: "editor" }));
    expect(entryFor("Locked")).toMatchObject({ value: "viewer" });
    host.querySelector("form")?.reset();
    await vi.waitFor(() => expect(entryFor("Free")).toMatchObject({ value: "viewer" }));
  });

  it("follows a controlled select when the app changes its value", async () => {
    const roleSelect = (value: string) =>
      createElement(Select, {
        "aria-label": "Role",
        options: ROLES,
        value,
        onChange: () => undefined,
      });
    await render(roleSelect("viewer"));
    await render(roleSelect("editor"));
    expect(entryFor("Role")).toMatchObject({ value: "editor" });
  });

  it("hands a failed press to the page's error reporting", async () => {
    const reported: Array<unknown> = [];
    const onError = (event: ErrorEvent) => {
      event.preventDefault();
      reported.push(event.error);
    };
    window.addEventListener("error", onError);
    vi.spyOn(console, "warn").mockReturnValue(undefined);
    const failure = new Error("offline");
    const failNow = () => {
      throw failure;
    };
    await render(
      createElement(Button, { onClick: failNow }, "Now"),
      createElement(Button, { onClick: () => Promise.reject(failure) }, "Later"),
    );
    await takeStep("Now", "press");
    await takeStep("Later", "press");
    window.removeEventListener("error", onError);
    expect(reported).toStrictEqual([failure, failure]);
  });
});
