import { connectAgentBridge, type AgentPermission } from "@q9stack/design-system";

type ConnectedAgent = ReturnType<typeof connectAgentBridge>["agent"];

interface AgentHandle extends Pick<ConnectedAgent, "snapshot" | "query" | "act"> {
  readonly disconnect: () => void;
}

declare global {
  interface Window {
    __q9Agent?: AgentHandle;
  }
}

const ALLOWED_ACTIONS: ReadonlySet<string> = new Set(["press", "setValue"]);

/** Nobody is there to answer a `data-agent-confirm` sentence, so those steps are always refused. */
const allowStep: AgentPermission = ({ action, confirm }) =>
  confirm === undefined && ALLOWED_ACTIONS.has(action);

/**
 * Puts `window.__q9Agent` on the page for browser journeys and local tooling. It needs both a dev
 * server and VITE_AGENT_BRIDGE=true. DEV is false in every production build, so the flag alone
 * cannot ship the bridge and the bundler drops it.
 */
export const mountAgentBridge = (): void => {
  if (!import.meta.env.DEV || import.meta.env.VITE_AGENT_BRIDGE !== "true") return;
  if (typeof window === "undefined" || window.__q9Agent !== undefined) return;

  const { agent, unregisterTools } = connectAgentBridge({ allow: allowStep });
  window.__q9Agent = {
    snapshot: agent.snapshot,
    query: agent.query,
    act: agent.act,
    disconnect: () => {
      unregisterTools();
      delete window.__q9Agent;
    },
  };
};
