import { createFileRoute } from "@tanstack/react-router";
import { name as projectSlug } from "../../../../../package.json";

const report = () =>
  Response.json({
    ok: true,
    service: projectSlug,
    release: process.env.RELEASE_TAG ?? "dev",
  });

/** Liveness for deploy smoke checks: says which release answers, without touching the backend. */
export const Route = createFileRoute("/api/health")({
  server: { handlers: { GET: report } },
});
