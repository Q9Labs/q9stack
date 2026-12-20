import { defineRule, type ESTree } from "@oxlint/plugins";

const MAX_RETURNS = 5;

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Cap exit count (return statements) per function to keep control flow simple.",
    },
    messages: {
      tooMany:
        "Function has {{count}} return statements (max {{max}}). Split or simplify control flow.",
    },
  },
  create(context) {
    const stack: Array<{ readonly node: ESTree.Node; returns: number }> = [];
    const enter = (node: ESTree.Node) => {
      stack.push({ node, returns: 0 });
    };
    const exit = () => {
      const frame = stack.pop();
      if (frame !== undefined && frame.returns > MAX_RETURNS) {
        context.report({
          node: frame.node,
          messageId: "tooMany",
          data: { count: String(frame.returns), max: String(MAX_RETURNS) },
        });
      }
    };
    return {
      FunctionDeclaration: enter,
      "FunctionDeclaration:exit": exit,
      FunctionExpression: enter,
      "FunctionExpression:exit": exit,
      ArrowFunctionExpression: enter,
      "ArrowFunctionExpression:exit": exit,
      ReturnStatement() {
        const current = stack[stack.length - 1];
        if (current !== undefined) current.returns += 1;
      },
    };
  },
});
