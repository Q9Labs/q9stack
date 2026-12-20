/// <reference types="vite-plus/client" />
import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vite-plus/test";
import { api } from "./_generated/api";
import schema from "./schema.ts";
import { MAX_WORKSPACES_PER_OWNER } from "./workspaces.ts";

const startBackend = () =>
  convexTest({ schema, modules: import.meta.glob(["./**/*.*s", "!./**/*.test.ts"]) });

const ACME = { slug: "acme", name: "Acme" };
const ALICE = { subject: "user-alice" };
const BOB = { subject: "user-bob" };

const failure = (code: string) => ({ data: expect.objectContaining({ code }) });

describe("workspaces", () => {
  it("rejects anonymous reads and writes", async () => {
    const backend = startBackend();
    await expect(backend.query(api.workspaces.listMine, {})).rejects.toMatchObject(
      failure("unauthenticated"),
    );
    await expect(backend.mutation(api.workspaces.create, ACME)).rejects.toMatchObject(
      failure("unauthenticated"),
    );
  });

  it("lets an owner create a workspace and read it back with a trimmed name", async () => {
    const alice = startBackend().withIdentity(ALICE);
    await alice.mutation(api.workspaces.create, { slug: "acme", name: "  Acme  " });
    expect(await alice.query(api.workspaces.listMine, {})).toMatchObject([
      { slug: "acme", name: "Acme", ownerUserId: ALICE.subject },
    ]);
  });

  it("logs the created workspace without its name or the owner's email", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const alice = startBackend().withIdentity({ ...ALICE, email: "alice@example.com" });
    const workspaceId = await alice.mutation(api.workspaces.create, ACME);
    const lines = consoleLog.mock.calls.map(([line]) => JSON.parse(String(line)));
    consoleLog.mockRestore();
    expect(lines).toEqual([
      {
        ts: expect.any(String),
        level: "info",
        event: "workspace.created",
        service: expect.stringMatching(/-convex$/),
        context: { workspaceId, slug: ACME.slug, ownerUserId: ALICE.subject },
      },
    ]);
  });

  it("never shows one user's workspaces to another", async () => {
    const backend = startBackend();
    await backend.withIdentity(ALICE).mutation(api.workspaces.create, ACME);
    expect(await backend.withIdentity(BOB).query(api.workspaces.listMine, {})).toEqual([]);
  });

  it.each([
    { code: "invalid_slug", input: { slug: "Not A Slug", name: "Acme" } },
    { code: "invalid_name", input: { slug: "acme", name: "   " } },
    { code: "invalid_name", input: { slug: "acme", name: "a".repeat(81) } },
  ])("rejects $input with $code", async ({ code, input }) => {
    const alice = startBackend().withIdentity(ALICE);
    await expect(alice.mutation(api.workspaces.create, input)).rejects.toMatchObject(failure(code));
    expect(await alice.query(api.workspaces.listMine, {})).toEqual([]);
  });

  it("rejects a slug another user already took", async () => {
    const backend = startBackend();
    await backend.withIdentity(ALICE).mutation(api.workspaces.create, ACME);
    await expect(
      backend.withIdentity(BOB).mutation(api.workspaces.create, ACME),
    ).rejects.toMatchObject(failure("slug_taken"));
  });

  it("refuses the workspace that listMine could not show", async () => {
    const alice = startBackend().withIdentity(ALICE);
    for (let index = 0; index < MAX_WORKSPACES_PER_OWNER; index += 1) {
      await alice.mutation(api.workspaces.create, { slug: `team-${index}`, name: "Team" });
    }
    await expect(alice.mutation(api.workspaces.create, ACME)).rejects.toMatchObject(
      failure("workspace_limit"),
    );
    expect(await alice.query(api.workspaces.listMine, {})).toHaveLength(MAX_WORKSPACES_PER_OWNER);
  });
});
