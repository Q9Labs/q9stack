import { createAgent, registerTools, type AgentAction } from "@ui-sdk/react/agent";

/**
 * Answers whether an agent may take one step. `step.confirm` carries the sentence of a control
 * marked `data-agent-confirm`; returning true for it answers on the person's behalf.
 */
export type AgentPermission = (
  step: AgentAction,
  options: { readonly signal: AbortSignal },
) => boolean | Promise<boolean>;

/**
 * Opt-in: lets an assistant read and operate the primitives on the page, and offers the same tools
 * to the browser's own agent where WebMCP exists. Call once, from browser code only.
 */
export const connectAgentBridge = ({ allow }: { readonly allow: AgentPermission }) => {
  const agent = createAgent({ allow });
  // The bridge already asks `allow` for every step, so asking here too would prompt twice.
  const unregisterTools = registerTools(agent, { allow: () => true });
  return { agent, unregisterTools };
};
