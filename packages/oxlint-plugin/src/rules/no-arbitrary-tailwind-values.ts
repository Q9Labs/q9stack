import { defineRule } from "@oxlint/plugins";
import { jsxStringLiteral } from "../ast.ts";

const ARBITRARY_TAILWIND = /\[[^\]]+\]/;

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid arbitrary bracket Tailwind values in className." },
    messages: {
      arbitrary: "Arbitrary Tailwind value in className; use design-system tokens and primitives.",
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "className") return;
        const text = jsxStringLiteral(node.value);
        if (text !== null && ARBITRARY_TAILWIND.test(text)) {
          context.report({ node, messageId: "arbitrary" });
        }
      },
    };
  },
});
