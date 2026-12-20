import { defineRule, type Context, type ESTree } from "@oxlint/plugins";
import { directCalleeName, memberName, unwrap, walk } from "../ast.ts";

const PUBLIC_BUILDERS = new Set(["query", "mutation", "action", "httpAction"]);
const AUTH_GUARDS = new Set(["requireIdentity", "requireMember", "authorize"]);
const DATA_MEMBERS = new Set([
  "db",
  "storage",
  "runMutation",
  "runQuery",
  "runAction",
  "scheduler",
]);
const EXEMPTION = "publicAuthExempt";

type Handler = ESTree.ArrowFunctionExpression | ESTree.Function;

const isHandler = (node: ESTree.Node): node is Handler =>
  node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression";

const propertyKeyName = (key: ESTree.PropertyKey): string | null => {
  if (key.type === "Identifier") return key.name;
  if (key.type === "Literal" && typeof key.value === "string") {
    return key.value;
  }
  return null;
};

const handlerOf = (call: ESTree.CallExpression): Handler | null => {
  const [first] = call.arguments;
  if (first === undefined || first.type === "SpreadElement") return null;
  const value = unwrap(first);
  if (isHandler(value)) return value;
  if (value.type !== "ObjectExpression") return null;
  for (const property of value.properties) {
    if (property.type === "Property" && propertyKeyName(property.key) === "handler") {
      return isHandler(property.value) ? property.value : null;
    }
  }
  return null;
};

const isNestedInFunction = (node: ESTree.Node, stopAt: ESTree.Node): boolean => {
  let current: ESTree.Node | null = node.parent;
  while (current !== null && current !== stopAt && current.type !== "Program") {
    if (
      current.type === "ArrowFunctionExpression" ||
      current.type === "FunctionExpression" ||
      current.type === "FunctionDeclaration"
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
};

const isDataAccess = (node: ESTree.Node, ctxName: string): boolean =>
  node.type === "MemberExpression" &&
  node.object.type === "Identifier" &&
  node.object.name === ctxName &&
  DATA_MEMBERS.has(memberName(node) ?? "");

const isValidExemption = (call: ESTree.CallExpression): boolean => {
  const reason = call.arguments[0];
  if (reason === undefined || reason.type === "SpreadElement") return false;
  const unwrapped = unwrap(reason);
  return (
    unwrapped.type === "Literal" &&
    typeof unwrapped.value === "string" &&
    unwrapped.value.trim() !== ""
  );
};

const earlier = (current: ESTree.Node | null, candidate: ESTree.Node): ESTree.Node =>
  current === null || candidate.range[0] < current.range[0] ? candidate : current;

const inspectHandler = (context: Context, call: ESTree.CallExpression): void => {
  const handler = handlerOf(call);
  if (handler === null || handler.body === null) {
    context.report({ node: call, messageId: "missing" });
    return;
  }
  const firstParam = handler.params[0];
  const ctxName = firstParam?.type === "Identifier" ? firstParam.name : "ctx";
  const found: { access: ESTree.Node | null; auth: ESTree.Node | null } = {
    access: null,
    auth: null,
  };
  const body = handler.body;

  walk(body, (node) => {
    if (isDataAccess(node, ctxName)) found.access = earlier(found.access, node);
    if (node.type !== "CallExpression") return;
    const calleeName = directCalleeName(node);
    if (calleeName !== null && AUTH_GUARDS.has(calleeName) && !isNestedInFunction(node, body)) {
      found.auth = earlier(found.auth, node);
    }
    if (calleeName !== EXEMPTION) return;
    if (isValidExemption(node)) found.auth = earlier(found.auth, node);
    else context.report({ node, messageId: "emptyReason" });
  });

  if (found.auth === null) {
    context.report({ node: call, messageId: "missing" });
    return;
  }
  if (found.access !== null && found.access.range[0] < found.auth.range[0]) {
    context.report({ node: found.access, messageId: "late" });
  }
};

const directlyExported = (call: ESTree.CallExpression): boolean => {
  const declarator = call.parent;
  if (declarator === null) return false;
  if (declarator.type === "ExportDefaultDeclaration") return true;
  if (declarator.type !== "VariableDeclarator") return false;
  const declaration = declarator.parent;
  return (
    declaration !== null &&
    declaration.type === "VariableDeclaration" &&
    declaration.parent !== null &&
    declaration.parent.type === "ExportNamedDeclaration"
  );
};

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Require an auth check before stored-data access in public Convex functions.",
    },
    messages: {
      missing:
        'Public Convex function lacks an auth guard (`requireIdentity`, `requireMember`, `authorize`) or `publicAuthExempt("reason")`.',
      late: "The auth check must execute before accessing Convex data or storage.",
      emptyReason: "`publicAuthExempt` requires a non-empty string literal reason.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const calleeName = directCalleeName(node);
        if (calleeName !== null && PUBLIC_BUILDERS.has(calleeName) && directlyExported(node)) {
          inspectHandler(context, node);
        }
      },
    };
  },
});
