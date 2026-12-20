import { defineRule, type ESTree } from "@oxlint/plugins";
import { hasCommentAbove, isEffectMember, unwrap } from "../ast.ts";

const isEmptyValue = (node: ESTree.Expression): boolean => {
  const value = unwrap(node);
  if (value.type === "Literal") {
    return value.value === null || value.value === false || value.value === "";
  }
  if (value.type === "Identifier") return value.name === "undefined";
  if (value.type === "ArrayExpression") return value.elements.length === 0;
  if (value.type === "ObjectExpression") return value.properties.length === 0;
  return value.type === "UnaryExpression" && value.operator === "void";
};

type Callback = ESTree.ArrowFunctionExpression | ESTree.Function;

const isFunction = (node: ESTree.Node): node is Callback =>
  node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression";

const returnsOnlyEmpty = (callback: Callback): boolean => {
  const { body } = callback;
  if (body === null) return false;
  if (body.type !== "BlockStatement") return isEmptyValue(body);
  const statements = body.body;
  if (statements.length === 0) return true;
  const [only] = statements;
  if (statements.length !== 1 || only === undefined || only.type !== "ReturnStatement") {
    return false;
  }
  return only.argument === null || only.argument === undefined || isEmptyValue(only.argument);
};

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid catches that discard an error without an explicit reason." },
    messages: {
      silent:
        "Do not discard this error. Return a typed answer, log why quiet is right, or rethrow it.",
    },
  },
  create(context) {
    const report = (node: ESTree.Node) => {
      if (!hasCommentAbove(context, node)) context.report({ node, messageId: "silent" });
    };

    return {
      CatchClause(node) {
        const statements = node.body.body;
        if (statements.length === 0) {
          report(node);
          return;
        }
        const [only] = statements;
        if (
          statements.length === 1 &&
          only !== undefined &&
          only.type === "ReturnStatement" &&
          (only.argument === null || only.argument === undefined || isEmptyValue(only.argument))
        ) {
          report(node);
        }
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== "MemberExpression" || callee.computed) return;
        if (callee.property.type !== "Identifier") return;
        const [callback] = node.arguments;
        if (callback === undefined || !isFunction(callback)) return;
        if (callee.property.name === "catch" && returnsOnlyEmpty(callback)) {
          report(callee.property);
          return;
        }
        if (
          (callee.property.name === "orElseSucceed" || callee.property.name === "catchAll") &&
          isEffectMember(callee, callee.property.name)
        ) {
          const ignoresError =
            callback.params.length === 0 ||
            callback.params.every(
              (parameter) => parameter.type === "Identifier" && parameter.name.startsWith("_"),
            );
          if (ignoresError || returnsOnlyEmpty(callback)) report(callee.property);
        }
      },
    };
  },
});
