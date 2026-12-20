import { defineRule } from "@oxlint/plugins";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid em dashes in UI copy." },
    messages: {
      emDash: "Do not use em dashes in UI copy; use a colon, comma, or separate sentence.",
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === "string" && node.value.includes("\u2014")) {
          context.report({ node, messageId: "emDash" });
        }
      },
      JSXText(node) {
        if (node.value.includes("\u2014")) {
          context.report({ node, messageId: "emDash" });
        }
      },
    };
  },
});
