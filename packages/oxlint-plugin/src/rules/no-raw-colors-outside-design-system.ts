import { defineRule } from "@oxlint/plugins";

const RAW_COLOR =
  /#(?:[\da-fA-F]{3,4}|[\da-fA-F]{6}|[\da-fA-F]{8})\b|\b(?:rgb|rgba|hsl|hsla|oklch)\(/;

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid raw colour literals outside design-system token definitions." },
    messages: {
      raw: "Raw colour literal outside design-system tokens; reference a CSS token instead.",
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === "string" && RAW_COLOR.test(node.value)) {
          context.report({ node, messageId: "raw" });
        }
      },
    };
  },
});
