import { defineRule } from "@oxlint/plugins";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid inline JSX style attributes." },
    messages: {
      inline: "Inline `style={...}` is forbidden; define variants in packages/design-system.",
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type === "JSXIdentifier" && node.name.name === "style") {
          context.report({ node, messageId: "inline" });
        }
      },
    };
  },
});
