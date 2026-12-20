import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite-plus";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig(({ command, mode }) => {
  // Vite only exposes VITE_ names to app code. Server routes read the rest from process.env,
  // which the Worker fills from its bindings and the dev server fills from the root .env files.
  if (command === "serve") Object.assign(process.env, loadEnv(mode, repoRoot, ""));
  return {
    envDir: repoRoot,
    server: { port: Number(process.env.PORT ?? 3000), strictPort: true },
    ...(command === "build"
      ? {
          ssr: {
            noExternal: true,
            resolve: {
              conditions: ["workerd", "worker", "browser", "import", "module", "default"],
            },
          },
        }
      : {}),
    plugins: [tanstackStart(), viteReact()],
  };
});
