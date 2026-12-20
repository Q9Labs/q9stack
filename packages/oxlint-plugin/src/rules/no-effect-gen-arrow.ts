import { defineRule } from "@oxlint/plugins";
import { isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Require generator functions (function*) in Effect.gen." },
    messages: {
      arrow: "Pass a generator (`function* () { ... }`) to `Effect.gen`, not an arrow function.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (!isEffectMember(callee, "gen")) return;
        const [first] = node.arguments;
        if (first?.type === "ArrowFunctionExpression") {
          context.report({ node: first, messageId: "arrow" });
        }
      },
    };
  },
});
