import type { Context, ESTree } from "@oxlint/plugins";

/** Strips wrappers that do not change what an expression evaluates to. */
export const unwrap = (node: ESTree.Expression): ESTree.Expression => {
  switch (node.type) {
    case "ChainExpression":
    case "ParenthesizedExpression":
    case "TSNonNullExpression":
      return unwrap(node.expression);
    default:
      return node;
  }
};

/** Returns the identifier name when a call invokes an identifier directly. */
export const directCalleeName = (call: ESTree.CallExpression): string | null => {
  const callee = unwrap(call.callee);
  return callee.type === "Identifier" ? callee.name : null;
};

/** True when `node` is `Effect.<name>`. */
export const isEffectMember = (node: ESTree.Node, name: string): boolean => {
  if (node.type !== "MemberExpression" || node.computed) return false;
  const owner = unwrap(node.object);
  return owner.type === "Identifier" && owner.name === "Effect" && node.property.name === name;
};

/** True when an object literal defines `key`. */
export const hasKey = (node: ESTree.Node, key: string): boolean =>
  node.type === "ObjectExpression" &&
  node.properties.some(
    (property) =>
      property.type === "Property" &&
      ((property.key.type === "Identifier" && property.key.name === key) ||
        (property.key.type === "Literal" && property.key.value === key)),
  );

/** Returns the non-computed property name of a member expression. */
export const memberName = (node: ESTree.MemberExpression): string | null =>
  !node.computed && node.property.type === "Identifier" ? node.property.name : null;

/** True when the line immediately above `node` carries a non-empty comment. */
export const hasCommentAbove = (context: Context, node: ESTree.Node): boolean => {
  const line = node.loc.start.line;
  return context.sourceCode
    .getAllComments()
    .some((comment) => comment.loc.end.line === line - 1 && comment.value.trim() !== "");
};

const isNode = (value: unknown): value is ESTree.Node =>
  typeof value === "object" && value !== null && "type" in value && "range" in value;

const walkValue = (value: unknown, visit: (node: ESTree.Node) => void): void => {
  if (isNode(value)) {
    walk(value, visit);
    return;
  }
  if (!Array.isArray(value)) return;
  for (const child of value) {
    if (isNode(child)) walk(child, visit);
  }
};

/** Extracts a static string literal from a JSX attribute value, or null when dynamic. */
export const jsxStringLiteral = (value: ESTree.JSXAttribute["value"]): string | null => {
  if (value === null) return null;
  if (value.type === "Literal" && typeof value.value === "string") return value.value;
  if (
    value.type === "JSXExpressionContainer" &&
    value.expression.type === "Literal" &&
    typeof value.expression.value === "string"
  ) {
    return value.expression.value;
  }
  return null;
};

/** Visits `node` and all descendants in source order. */
export const walk = (node: ESTree.Node, visit: (node: ESTree.Node) => void): void => {
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent" || key === "range" || key === "loc") continue;
    walkValue(value, visit);
  }
};
