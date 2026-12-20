import { defineRule } from "@oxlint/plugins";
import { directCalleeName, memberName, unwrap } from "../ast.ts";

const SLEEP_METHODS = new Set(["waitForTimeout", "sleep"]);

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid arbitrary time sleeps in tests (causes flaky, slow suites)." },
    messages: {
      sleep:
        "Do not sleep in tests (`{{name}}`). Wait on a real event, condition, or fake timer instead.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const direct = directCalleeName(node);
        if (direct === "setTimeout") {
          context.report({ node, messageId: "sleep", data: { name: "setTimeout" } });
          return;
        }
        const callee = unwrap(node.callee);
        if (callee.type === "MemberExpression") {
          const method = memberName(callee);
          if (method !== null && SLEEP_METHODS.has(method)) {
            context.report({ node, messageId: "sleep", data: { name: method } });
          }
        }
      },
    };
  },
});
