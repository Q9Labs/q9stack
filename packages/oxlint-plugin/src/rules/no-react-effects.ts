import { defineRule } from "@oxlint/plugins";
import { directCalleeName, memberName, unwrap } from "../ast.ts";

const BANNED_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid ad-hoc useEffect/useLayoutEffect in UI components." },
    messages: {
      effect:
        "Avoid {{name}} in components; derive values during render, handle work in event handlers, or isolate external subscriptions in a dedicated hook.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const direct = directCalleeName(node);
        if (direct !== null && BANNED_HOOKS.has(direct)) {
          context.report({ node, messageId: "effect", data: { name: direct } });
          return;
        }
        const callee = unwrap(node.callee);
        if (callee.type === "MemberExpression") {
          const prop = memberName(callee);
          if (prop !== null && BANNED_HOOKS.has(prop)) {
            context.report({ node, messageId: "effect", data: { name: prop } });
          }
        }
      },
    };
  },
});
