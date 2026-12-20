import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite-plus";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

/**
 * Vendor code changes less often than app code, so browsers cache it apart. Convex and Better Auth
 * need no group because they split off at their dynamic imports. @tanstack/react-start has to stay
 * out of the router group: it imports the app's entry, which would pull the whole app in with it.
 */
const vendorChunks = [
  { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 4 },
  {
    name: "router",
    test: /node_modules[\\/](@tanstack[\\/](history|react-router|router-core)|seroval)[\\/]/,
    priority: 3,
  },
  { name: "ui", test: /node_modules[\\/]@ui-sdk[\\/]/, priority: 2 },
  { name: "effect", test: /node_modules[\\/]effect[\\/]/, priority: 1 },
];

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
    environments: {
      client: {
        build: {
          rolldownOptions: { output: { codeSplitting: { groups: vendorChunks } } },
        },
      },
    },
    plugins: [tanstackStart(), viteReact()],
  };
});
