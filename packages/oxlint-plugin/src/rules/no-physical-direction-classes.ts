import { defineRule } from "@oxlint/plugins";
import { jsxStringLiteral } from "../ast.ts";

const PHYSICAL_CLASS =
  /(?:^|\s)(?:(?:sm|md|lg|xl|2xl|hover|focus|dark):)*(?:ml-|mr-|pl-|pr-|left-|right-|text-left\b|text-right\b|rounded-l(?:$|-|\s)|rounded-r(?:$|-|\s)|border-l(?:$|-|\s)|border-r(?:$|-|\s))/;

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Require RTL-safe logical CSS/Tailwind direction utilities." },
    messages: {
      physical:
        "Physical left/right class breaks RTL; use logical utilities (ms-, me-, ps-, pe-, start-, end-, text-start, text-end).",
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier" || node.name.name !== "className") return;
        const text = jsxStringLiteral(node.value);
        if (text !== null && PHYSICAL_CLASS.test(text)) {
          context.report({ node, messageId: "physical" });
        }
      },
    };
  },
});
