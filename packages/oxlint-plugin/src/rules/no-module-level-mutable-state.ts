import { defineRule } from "@oxlint/plugins";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid mutable module-level variables." },
    messages: {
      mutable:
        "Do not keep mutable state at module scope; pass state explicitly or keep it inside a request/service.",
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const statement of program.body) {
          const decl =
            statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
          if (
            decl?.type === "VariableDeclaration" &&
            (decl.kind === "let" || decl.kind === "var")
          ) {
            context.report({ node: decl, messageId: "mutable" });
          }
        }
      },
    };
  },
});
