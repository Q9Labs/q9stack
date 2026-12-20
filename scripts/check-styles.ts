import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import ownership from "../packages/design-system/src/styles/groups.json" with { type: "json" };
import { readStylesheet, type Declaration } from "./css-declarations.ts";

/**
 * Enforces single-home design-system invariants:
 * - Styles live only in packages/design-system; apps/web keeps one entry stylesheet.
 * - Screens compose design-system primitives instead of writing raw className/style rules.
 * - Every colour, type scale, space, radius, shadow, z-index, duration, and curve is a token.
 * - Motion stays <= 300ms, never uses `transition: all`, never scales from 0, keeps :hover
 *   inside `@media (hover: hover)`, and stops infinite loops under prefers-reduced-motion.
 * - Each primitive group in styles/groups.json is styled in exactly one stylesheet and built in
 *   exactly one module, and every q9- class a module renders is defined by some stylesheet.
 */

const DESIGN_SYSTEM = "packages/design-system/src";
const WEB = "apps/web/src";
const WEB_ENTRY = `${WEB}/styles.css`;
const MOTION_TOKENS = `${DESIGN_SYSTEM}/styles/tokens/motion.css`;
const DEFINES_VALUES = /\/tokens\/|\/fonts\.css$/;
const GIT_LS_FILES = ["ls-files", "--cached", "--others", "--exclude-standard"];

const ownerOf = (className: string) =>
  ownership.groups.find((group) =>
    group.families.some((family) => className === family || className.startsWith(`${family}-`)),
  );

const classesIn = (selector: string): ReadonlyArray<string> =>
  [...selector.matchAll(/\.(q9-[\w-]+)/g)].flatMap((match) => match.slice(1, 2));

const listFiles = (folder: string): ReadonlyArray<string> => {
  const listed = spawnSync("git", [...GIT_LS_FILES, folder], { encoding: "utf8" });
  if (listed.status !== 0) throw new Error(`check-styles: git ls-files failed: ${listed.stderr}`);
  return listed.stdout.split("\n").filter((file) => file !== "" && existsSync(file));
};

type Found = { readonly file: string; readonly declaration: Declaration };

const stylesheets = listFiles(DESIGN_SYSTEM).filter((file) => file.endsWith(".css"));
const parsed = stylesheets.map((file) => ({ file, ...readStylesheet(readFileSync(file, "utf8")) }));
const components = parsed.filter(({ file }) => !DEFINES_VALUES.test(file));
const declarations: ReadonlyArray<Found> = components.flatMap(({ file, declarations: decls }) =>
  decls.map((declaration) => ({ file, declaration })),
);

const where = ({ file, declaration }: Found): string =>
  `${file}:${declaration.line} ${declaration.property}: ${declaration.value}`;

const splitParts = (value: string): ReadonlyArray<string> => {
  const found: Array<string> = [];
  let depth = 0;
  let current = "";
  for (const char of value) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (depth === 0 && /[\s,/]/.test(char)) {
      if (current !== "") found.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (current !== "") found.push(current);
  return found;
};

const isToken = (part: string): boolean =>
  /^var\(--[\w-]+\)$/.test(part) ||
  /^-?\d+(?:\.\d+)?%$/.test(part) ||
  (part.startsWith("calc(") && !/\d(?:px|rem|em|vh|vw)/.test(part.replace(/var\([^)]*\)/g, "")));

const declared = (properties: RegExp, allowed: (part: string) => boolean): ReadonlyArray<string> =>
  declarations
    .filter(({ declaration }) => properties.test(declaration.property))
    .filter(({ declaration }) => !splitParts(declaration.value).every(allowed))
    .map(where);

const KEYWORDS = new Set(["0", "auto", "inherit", "initial", "unset", "none", "normal"]);
const tokenOr =
  (...extra: ReadonlyArray<string>) =>
  (part: string): boolean =>
    KEYWORDS.has(part) || extra.includes(part) || isToken(part);

const SHAPE = /^var\(--r-(?:card|control|inner|pill|dot)\)$/;
const COLOUR =
  /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab|lch|hwb)\(|(?<![\w-])(?:white|black)(?![\w-])/i;
const TIME = /(?<![\w-])\d*\.?\d+m?s\b/;
const EASING = /(?<![\w-])(?:ease|ease-in|ease-out|ease-in-out|linear|cubic-bezier\(|steps\()/;
const MOTION = /^(?:transition|animation)(?:-duration|-delay|-timing-function)?$/;
const HAIRLINE =
  /^(?:inset )?0 0 0 (?:\d+(?:\.\d+)?px|var\(--stroke(?:-[\w-]+)?\)) (?:var\(--[\w-]+\)|color-mix\(.*\))$/;

const motionTokens = readFileSync(MOTION_TOKENS, "utf8");
const tokenValue = (name: string): string =>
  motionTokens.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim() ?? "";
const milliseconds = (time: string): number =>
  time.endsWith("ms") ? Number.parseFloat(time) : Number.parseFloat(time) * 1000;

const selectorList = (selector: string): ReadonlyArray<string> =>
  selector
    .split(/,(?![^(]*\))/)
    .map((one) => one.trim().replace(/\s+/g, " "))
    .filter((one) => one !== "");

const inReducedMotion = (atRules: ReadonlyArray<string>): boolean =>
  atRules.some((rule) => rule.includes("prefers-reduced-motion: reduce"));

const stoppedUnderReducedMotion = (file: string): ReadonlySet<string> =>
  new Set(
    declarations
      .filter((found) => found.file === file)
      .filter(({ declaration }) => inReducedMotion(declaration.atRules))
      .filter(({ declaration }) => /^animation(?:-name)?$/.test(declaration.property))
      .filter(({ declaration }) => declaration.value.replace(/ ?!important$/, "") === "none")
      .flatMap(({ declaration }) => selectorList(declaration.selectors.join(" "))),
  );

const covers = (stop: string, selector: string): boolean => {
  if (stop === selector) return true;
  if (!stop.endsWith(" *")) return false;
  const root = stop.slice(0, -2);
  return (
    selector.includes(" ") &&
    new RegExp(`^${root.replace(/[.[\]()]/g, "\\$&")}(?![\\w-])`).test(selector)
  );
};

const loops = declarations.filter(
  ({ declaration }) =>
    declaration.property === "animation" &&
    !inReducedMotion(declaration.atRules) &&
    /\binfinite\b/.test(declaration.value),
);

const webSources = listFiles(WEB);
const designSystemSources = listFiles(DESIGN_SYSTEM).filter(
  (file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"),
);

const matchingLines = (files: ReadonlyArray<string>, pattern: RegExp): ReadonlyArray<string> =>
  files.flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .flatMap((text, index) =>
        pattern.test(text) ? [`${file}:${index + 1} ${text.trim()}`] : [],
      ),
  );

const rendered = designSystemSources.flatMap((file) =>
  readFileSync(file, "utf8")
    .split("\n")
    .flatMap((text, index) =>
      [...text.matchAll(/className="([^"]+)"/g)]
        .flatMap((match) => (match[1] ?? "").split(/\s+/))
        .filter((name) => name.startsWith("q9-"))
        .map((name) => ({ file, line: index + 1, name })),
    ),
);
const defined = new Set(
  components.flatMap((sheet) => sheet.rules.flatMap((rule) => classesIn(rule.selector))),
);
const strayRule = (file: string, selector: string): boolean =>
  classesIn(selector).some((name) => ownerOf(name)?.css !== file.split("/").pop());

const rules: ReadonlyArray<{ readonly rule: string; readonly offenders: ReadonlyArray<string> }> = [
  {
    rule: `Styles live only in ${DESIGN_SYSTEM}; ${WEB_ENTRY} is the app's only stylesheet`,
    offenders: webSources.filter((file) => file.endsWith(".css") && file !== WEB_ENTRY),
  },
  {
    rule: "App screens compose design-system primitives instead of writing raw className or style",
    offenders: matchingLines(
      webSources.filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx")),
      /className=(?:\{\s*)?["'`]|style=\{/,
    ),
  },
  {
    rule: "Colours must use tokens (no raw hex/rgb/hsl/oklch/white/black outside tokens/)",
    offenders: declarations
      .filter(({ declaration }) => !/mask/.test(declaration.property))
      .filter(({ declaration }) => !declaration.property.startsWith("--"))
      .filter(({ declaration }) => COLOUR.test(declaration.value))
      .map(where),
  },
  {
    rule: "Type sizes, weights, line-heights, and letter-spacing must use tokens",
    offenders: declared(/^(?:font-size|font-weight|line-height|letter-spacing)$/, tokenOr()),
  },
  {
    rule: "Padding, margin, gap, and inset must use spacing tokens",
    offenders: declared(
      /^(?:padding|margin|gap|row-gap|column-gap|inset)(?:-(?:block|inline|top|right|bottom|left)(?:-(?:start|end))?)?$/,
      tokenOr(),
    ),
  },
  {
    rule: "Border radii must use card, control, inner, pill, or dot tokens",
    offenders: declared(
      /^border(?:-[a-z-]+)?-radius$/,
      (part) => part === "0" || part === "inherit" || SHAPE.test(part),
    ),
  },
  {
    rule: "Shadows must use shadow tokens or hairline token rings",
    offenders: declarations
      .filter(({ declaration }) => /^(?:box|text)-shadow$/.test(declaration.property))
      .filter(({ declaration }) =>
        declaration.value
          .split(/,(?![^(]*\))/)
          .some(
            (shadow) =>
              !/^(?:none|var\(--shadow-[\w-]+\))$/.test(shadow.trim()) &&
              !HAIRLINE.test(shadow.trim()),
          ),
      )
      .map(where),
  },
  {
    rule: "z-index must use var(--z-...)",
    offenders: declared(/^z-index$/, (part) => /^var\(--z-[\w-]+\)$/.test(part)),
  },
  {
    rule: "Durations and easing curves must use motion tokens",
    offenders: declarations
      .filter(({ declaration }) => MOTION.test(declaration.property))
      .filter(({ declaration }) => TIME.test(declaration.value) || EASING.test(declaration.value))
      .map(where),
  },
  {
    rule: "No transition: all; name the animated properties",
    offenders: declarations
      .filter(({ declaration }) => /^transition(?:-property)?$/.test(declaration.property))
      .filter(({ declaration }) => /(?<![\w-])all(?![\w-])/.test(declaration.value))
      .map(where),
  },
  {
    rule: "Interactive transitions stay <= 300ms",
    offenders: ["fast", "medium", "slow"]
      .map((name) => `duration-${name}`)
      .filter((name) => !(milliseconds(tokenValue(name)) <= 300))
      .map((name) => `${MOTION_TOKENS} --${name}: ${tokenValue(name)}`),
  },
  {
    rule: "Nothing scales from 0",
    offenders: declarations
      .filter(({ declaration }) => /^(?:transform|scale)$/.test(declaration.property))
      .filter(({ declaration }) => /scale\(0(?:\s*[,)])|^0$/.test(declaration.value))
      .map(where),
  },
  {
    rule: "Hover styles live inside @media (hover: hover)",
    offenders: components.flatMap(({ file, rules: fileRules }) =>
      fileRules
        .filter((rule) => rule.selector.includes(":hover"))
        .filter((rule) => !rule.atRules.some((at) => at.includes("(hover: hover)")))
        .map((rule) => `${file}:${rule.line} ${rule.selector}`),
    ),
  },
  {
    rule: "Infinite animations stop under prefers-reduced-motion: reduce",
    offenders: loops
      .filter((found) => {
        const stopped = stoppedUnderReducedMotion(found.file);
        return !selectorList(found.declaration.selectors.join(" ")).every((one) =>
          [...stopped].some((stop) => covers(stop, one)),
        );
      })
      .map(where),
  },
  {
    rule: "Each primitive group is styled only in its own stylesheet (styles/groups.json)",
    offenders: components.flatMap(({ file, rules: fileRules }) =>
      fileRules
        .filter((rule) => strayRule(file, rule.selector))
        .map((rule) => `${file}:${rule.line} ${rule.selector}`),
    ),
  },
  {
    rule: "Each primitive group is built only in its own module (styles/groups.json)",
    offenders: rendered
      .filter(({ file, name }) => ownerOf(name)?.tsx !== file.split("/").pop())
      .map(({ file, line, name }) => `${file}:${line} ${name}`),
  },
  {
    rule: "Every rendered q9- class is defined in a stylesheet",
    offenders: rendered
      .filter(({ name }) => !defined.has(name))
      .map(({ file, line, name }) => `${file}:${line} ${name}`),
  },
];

const broken = rules.filter(({ offenders }) => offenders.length > 0);
for (const { rule, offenders } of broken) {
  console.error(`check-styles: ${rule}\n  ${offenders.join("\n  ")}\n`);
}
if (broken.length > 0) process.exit(1);
console.log(`check-styles: ${rules.length} rules hold`);
