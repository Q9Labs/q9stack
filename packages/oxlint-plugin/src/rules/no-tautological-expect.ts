import { defineRule, type ESTree } from "@oxlint/plugins";
import { memberName, unwrap } from "../ast.ts";

const EQUALITY_MATCHERS = new Set(["toBe", "toEqual", "toStrictEqual"]);

const isLiteralEqual = (left: ESTree.Expression, right: ESTree.Expression): boolean => {
  const a = unwrap(left);
  const b = unwrap(right);
  if (a.type === "Literal" && b.type === "Literal") return a.value === b.value;
  if (a.type === "Identifier" && b.type === "Identifier") return a.name === b.name;
  return false;
};

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid tautological test assertions that can never fail." },
    messages: {
      tautology: "This assertion compares identical literals or identifiers and can never fail.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== "MemberExpression") return;
        const matcher = memberName(callee);
        if (matcher === null || !EQUALITY_MATCHERS.has(matcher)) return;
        const target = unwrap(callee.object);
        if (target.type !== "CallExpression") return;
        const expectFn = unwrap(target.callee);
        if (expectFn.type !== "Identifier" || expectFn.name !== "expect") return;
        const [actual] = target.arguments;
        const [expected] = node.arguments;
        if (
          actual === undefined ||
          expected === undefined ||
          actual.type === "SpreadElement" ||
          expected.type === "SpreadElement"
        ) {
          return;
        }
        if (isLiteralEqual(actual, expected)) {
          context.report({ node, messageId: "tautology" });
        }
      },
    };
  },
});
