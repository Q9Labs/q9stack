/// <reference types="vite-plus/client" />
import type {} from "@tanstack/react-start";

declare global {
  interface ImportMetaEnv {
    readonly VITE_AGENT_BRIDGE?: string;
    readonly VITE_CONVEX_URL?: string;
  }
}
