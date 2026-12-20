import { defineRule, type ESTree } from "@oxlint/plugins";
import { directCalleeName, memberName, unwrap, walk } from "../ast.ts";

const TEST_RUNNERS = new Set(["it", "test"]);
const MOCK_MATCHERS = new Set([
  "toHaveBeenCalled",
  "toHaveBeenCalledTimes",
  "toHaveBeenCalledWith",
  "toHaveBeenLastCalledWith",
  "toHaveBeenNthCalledWith",
]);

const matcherForExpect = (call: ESTree.CallExpression): string | null => {
  const callee = unwrap(call.callee);
  if (callee.type !== "MemberExpression") return null;
  const matcher = memberName(callee);
  if (matcher === null) return null;
  let owner: ESTree.Expression = unwrap(callee.object);
  if (owner.type === "MemberExpression" && memberName(owner) === "not") {
    owner = unwrap(owner.object);
  }
  if (owner.type !== "CallExpression" || directCalleeName(owner) !== "expect") return null;
  return matcher;
};

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid tests whose only assertions inspect mock call counts/args." },
    messages: {
      mockOnly:
        "This test only asserts mock calls without checking any observable output or state. Assert real behavior instead.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const runner = directCalleeName(node);
        if (runner === null || !TEST_RUNNERS.has(runner)) return;
        const callback = node.arguments[1];
        if (
          callback === undefined ||
          (callback.type !== "ArrowFunctionExpression" && callback.type !== "FunctionExpression") ||
          callback.body === null
        ) {
          return;
        }
        let total = 0;
        let mockOnly = 0;
        walk(callback.body, (child) => {
          if (child.type !== "CallExpression") return;
          const matcher = matcherForExpect(child);
          if (matcher === null) return;
          total += 1;
          if (MOCK_MATCHERS.has(matcher)) mockOnly += 1;
        });
        if (total > 0 && total === mockOnly) {
          context.report({ node, messageId: "mockOnly" });
        }
      },
    };
  },
});
