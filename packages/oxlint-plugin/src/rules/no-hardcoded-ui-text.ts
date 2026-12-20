import { defineRule, type ESTree } from "@oxlint/plugins";
import { jsxStringLiteral } from "../ast.ts";

const USER_FACING_PROPS = new Set([
  "title",
  "label",
  "placeholder",
  "alt",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-valuetext",
  "description",
  "hint",
  "message",
  "subtitle",
]);

const ESCAPE_COMMENT = /\/\/\s*i18n-ok:\s*\S/;
const HAS_WORDS = /\p{L}/u;

const stringFromAttr = (value: ESTree.JSXAttribute["value"]): string | null => {
  const literal = jsxStringLiteral(value);
  if (literal !== null) return literal;
  if (value?.type === "JSXExpressionContainer" && value.expression.type === "TemplateLiteral") {
    return value.expression.quasis.map((quasi) => quasi.value.raw).join("");
  }
  return null;
};

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Require UI text to come from the typed copy catalog." },
    messages: {
      text: "Hard-coded UI text. Add it to the copy catalog and read it via useCopy().",
      prop: "Hard-coded `{{prop}}`. Add it to the copy catalog and pass {{prop}}={copy...}.",
    },
  },
  create(context) {
    const { lines } = context.sourceCode;
    const escaped = (line: number): boolean =>
      [lines[line - 1] ?? "", lines[line - 2] ?? ""].some((text) => ESCAPE_COMMENT.test(text));
    return {
      JSXText(node) {
        if (HAS_WORDS.test(node.value) && !escaped(node.loc.start.line)) {
          context.report({ node, messageId: "text" });
        }
      },
      JSXAttribute(node) {
        const prop = node.name.type === "JSXIdentifier" ? node.name.name : "";
        if (!USER_FACING_PROPS.has(prop)) return;
        const text = stringFromAttr(node.value);
        if (text !== null && HAS_WORDS.test(text) && !escaped(node.loc.start.line)) {
          context.report({ node, messageId: "prop", data: { prop } });
        }
      },
    };
  },
});
