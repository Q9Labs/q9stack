/**
 * Parses stylesheets into declarations with their selector and at-rule context
 * so style checks can enforce token usage, motion budgets, and single-home rules
 * without an external CSS parser dependency.
 */

export interface Declaration {
  readonly line: number;
  readonly property: string;
  readonly value: string;
  readonly selectors: ReadonlyArray<string>;
  readonly atRules: ReadonlyArray<string>;
}

export interface Rule {
  readonly line: number;
  readonly selector: string;
  readonly atRules: ReadonlyArray<string>;
}

interface Block {
  readonly prelude: string;
  readonly line: number;
}

const stripComments = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));

const lineAt = (text: string, index: number): number => text.slice(0, index).split("\n").length;

const isAtRule = (prelude: string): boolean => prelude.startsWith("@");

export const readStylesheet = (source: string) => {
  const text = stripComments(source);
  const declarations: Array<Declaration> = [];
  const rules: Array<Rule> = [];
  const open: Array<Block> = [];
  let start = 0;

  const context = () => ({
    selectors: open.filter((block) => !isAtRule(block.prelude)).map((block) => block.prelude),
    atRules: open.filter((block) => isAtRule(block.prelude)).map((block) => block.prelude),
  });

  const takeDeclaration = (end: number): void => {
    const chunk = text.slice(start, end);
    const colon = chunk.indexOf(":");
    if (colon === -1 || chunk.trim() === "") return;
    const offset = start + chunk.search(/\S/);
    declarations.push({
      line: lineAt(text, offset),
      property: chunk.slice(0, colon).trim().toLowerCase(),
      value: chunk
        .slice(colon + 1)
        .trim()
        .replace(/\s+/g, " "),
      ...context(),
    });
  };

  let depth = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth > 0) continue;
    if (char === "{") {
      const prelude = text.slice(start, index).trim().replace(/\s+/g, " ");
      const line = lineAt(text, start + text.slice(start, index).search(/\S/));
      open.push({ prelude, line });
      if (!isAtRule(prelude)) rules.push({ line, selector: prelude, atRules: context().atRules });
      start = index + 1;
    } else if (char === ";") {
      takeDeclaration(index);
      start = index + 1;
    } else if (char === "}") {
      takeDeclaration(index);
      open.pop();
      start = index + 1;
    }
  }
  return { declarations, rules };
};
