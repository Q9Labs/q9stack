import { defineRule, type ESTree } from "@oxlint/plugins";

const BANNED_EXACT = new Set([
  "data",
  "info",
  "item",
  "obj",
  "tmp",
  "temp",
  "val",
  "res",
  "helper",
  "util",
  "utils",
  "manager",
]);

const BANNED_SUFFIX = /(?:Helper|Util|Utils|Manager|Info|Data)$/;

export default defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Forbid vague placeholder names like data, info, util, helper, manager." },
    messages: {
      vague: "Rename `{{name}}` to a domain term that says what it holds or does.",
    },
  },
  create(context) {
    const checkIdentifier = (node: ESTree.BindingIdentifier) => {
      if (BANNED_EXACT.has(node.name) || BANNED_SUFFIX.test(node.name)) {
        context.report({ node, messageId: "vague", data: { name: node.name } });
      }
    };
    return {
      VariableDeclarator(node) {
        if (node.id.type === "Identifier") checkIdentifier(node.id);
      },
      FunctionDeclaration(node) {
        if (node.id !== null) checkIdentifier(node.id);
      },
    };
  },
});
