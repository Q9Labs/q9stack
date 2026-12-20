import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";

/** Resolves semantic tokens through the palette and checks WCAG 2 contrast for every text tier. */

const tokensIn = (file: string): Map<string, string> =>
  new Map(
    [
      ...readFileSync(new URL(`./styles/tokens/${file}`, import.meta.url), "utf8").matchAll(
        /--([\w-]+):\s*([^;]+);/g,
      ),
    ].map((match) => [match[1] ?? "", (match[2] ?? "").trim()]),
  );

const themeTokens = (theme: "light" | "dark"): Map<string, string> =>
  new Map([...tokensIn("palette.css"), ...tokensIn("light.css"), ...tokensIn(`${theme}.css`)]);

const resolve = (tokens: Map<string, string>, name: string): string => {
  const value = tokens.get(name) ?? "";
  const alias = /^var\(--([\w-]+)\)$/.exec(value);
  return alias?.[1] === undefined ? value : resolve(tokens, alias[1]);
};

const luminance = (oklch: string): number => {
  const [lightness = 0, chroma = 0, hue = 0] = (/oklch\(([^)]+)\)/.exec(oklch)?.[1] ?? "")
    .split(/\s+/)
    .map(Number);
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (channel: number) => Math.min(1, Math.max(0, channel));
  const red = clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const green = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const blue = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (tokens: Map<string, string>, fg: string, bg: string): number => {
  const [lighter, darker] = [luminance(resolve(tokens, fg)), luminance(resolve(tokens, bg))].sort(
    (x, y) => y - x,
  );
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
};

const SURFACES = ["bg", "surface", "card", "raised", "soft"];
const TEXT_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ...["text", "text-2", "text-3"].flatMap((fg) => SURFACES.map((bg) => [fg, bg] as const)),
  ["on-ink", "ink"],
  ["on-accent", "accent"],
  ["on-danger", "danger"],
  ["accent-text", "accent-soft"],
  ["success-text", "success-soft"],
  ["warning-text", "warning-soft"],
  ["danger-text", "danger-soft"],
  ["danger-text", "card"],
  ["success-text", "card"],
];
const UI_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["focus-ring", "bg"],
  ["focus-ring", "card"],
  ["accent", "card"],
  ["danger", "card"],
];

describe.each(["light", "dark"] as const)("%s theme contrast", (theme) => {
  const tokens = themeTokens(theme);
  const failing = (pairs: ReadonlyArray<readonly [string, string]>, minimum: number) =>
    pairs
      .map(([fg, bg]) => ({ pair: `${fg} on ${bg}`, ratio: contrast(tokens, fg, bg) }))
      .filter(({ ratio }) => ratio < minimum)
      .map(({ pair, ratio }) => `${pair}: ${ratio.toFixed(2)}`);

  it("keeps every text tier at WCAG AA (4.5:1) on every surface it sits on", () => {
    expect(failing(TEXT_PAIRS, 4.5)).toStrictEqual([]);
  });

  it("keeps focus rings and solid signals at 3:1 against their surface", () => {
    expect(failing(UI_PAIRS, 3)).toStrictEqual([]);
  });
});
