import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";
import manifest from "../../package.json" with { type: "json" };

export default {
  projectId: manifest.name,
  targets: [
    {
      name: "web",
      engine: web({ viewport: { width: 1280, height: 800 }, colorScheme: "light" }),
      app: {
        url: process.env.E2E_APP_URL ?? "http://localhost:3000",
        identity: manifest.name,
      },
    },
  ],
  workers: 1,
  retries: 0,
  timeout: 120_000,
  assertionTimeout: 15_000,
  trace: "on",
  output: ".e2e",
  cache: { mode: "read-write", dir: ".e2e/cache" },
} satisfies E2EConfig;
