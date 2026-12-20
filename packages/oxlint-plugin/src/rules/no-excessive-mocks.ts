import { defineRule } from "@oxlint/plugins";
import { memberName, unwrap } from "../ast.ts";

const MAX_MOCKS_PER_FILE = 3;
const MOCK_METHODS = new Set(["mock", "doMock", "spyOn", "stubGlobal", "stubEnv"]);

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Cap mocking per test file to push tests toward real collaborators and fakes at boundaries.",
    },
    messages: {
      tooMany:
        "More than {{max}} mocks/spies in one test file ({{count}}). Test real behavior or use a small boundary fake instead.",
    },
  },
  create(context) {
    let count = 0;
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== "MemberExpression") return;
        const object = unwrap(callee.object);
        const method = memberName(callee);
        if (
          object.type === "Identifier" &&
          object.name === "vi" &&
          method !== null &&
          MOCK_METHODS.has(method)
        ) {
          count += 1;
          if (count > MAX_MOCKS_PER_FILE) {
            context.report({
              node,
              messageId: "tooMany",
              data: { max: String(MAX_MOCKS_PER_FILE), count: String(count) },
            });
          }
        }
      },
    };
  },
});
