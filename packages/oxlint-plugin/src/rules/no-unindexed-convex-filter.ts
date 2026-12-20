import { defineRule, type ESTree } from "@oxlint/plugins";
import { memberName, unwrap } from "../ast.ts";

const startsWithDbQuery = (node: ESTree.Expression): boolean => {
  let current: ESTree.Expression = unwrap(node);
  while (current.type === "CallExpression") {
    const callee = unwrap(current.callee);
    if (callee.type !== "MemberExpression") return false;
    const prop = memberName(callee);
    if (prop === "query") {
      const owner = unwrap(callee.object);
      return owner.type === "MemberExpression" && memberName(owner) === "db";
    }
    current = unwrap(callee.object);
  }
  return false;
};

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid unindexed .filter() scans on Convex queries." },
    messages: {
      unindexed: "Avoid `.filter()` on Convex queries; declare an index and use `.withIndex()`.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== "MemberExpression" || memberName(callee) !== "filter") return;
        if (startsWithDbQuery(callee.object)) {
          context.report({ node: callee.property, messageId: "unindexed" });
        }
      },
    };
  },
});
