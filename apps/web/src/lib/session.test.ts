import { describe, expect, it } from "vite-plus/test";
import { sessionStateFrom } from "./session.ts";

const ALICE = { user: { email: "alice@example.com" } };

describe("sessionStateFrom", () => {
  it.each([
    { snapshot: { data: null, isPending: true, error: null }, status: "pending" },
    { snapshot: { data: null, isPending: false, error: { status: 503 } }, status: "unavailable" },
    { snapshot: { data: null, isPending: false, error: null }, status: "signedOut" },
    { snapshot: { data: ALICE, isPending: true, error: null }, status: "signedIn" },
  ])("reads $snapshot as $status", ({ snapshot, status }) => {
    expect(sessionStateFrom(snapshot).status).toBe(status);
  });
});
