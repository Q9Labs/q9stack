import type { LocaleCode, TextDirection } from "@q9stack/domain";

export interface CopyCatalog {
  readonly locale: LocaleCode;
  readonly direction: TextDirection;
  readonly appTitle: string;
  readonly dismiss: string;
  readonly errorTitle: string;
  readonly errorDescription: string;
  readonly retryAction: string;
  readonly notFoundTitle: string;
  readonly notFoundDescription: string;
  readonly notFoundAction: string;
  readonly promptTitle: string;
  readonly promptParagraphs: ReadonlyArray<string>;
}

export const en: CopyCatalog = {
  locale: "en",
  direction: "ltr",
  appTitle: "q9stack",
  dismiss: "Dismiss",
  errorTitle: "This page could not load",
  errorDescription: "Something went wrong on our side. Try again in a moment.",
  retryAction: "Try again",
  notFoundTitle: "Page not found",
  notFoundDescription: "The link may be old, or the page may have moved.",
  notFoundAction: "Go to the home page",
  promptTitle: "This page is blank on purpose",
  promptParagraphs: [
    "Replace it with your product's own interface. Design that interface from scratch, around what the product does. There is no starter layout to extend.",
    "Read AGENTS.md and docs/philosophy.md first, and write down what the product is and how it should feel. Follow .agents/skills/ui-sdk/SKILL.md when you build the UI, and compose it from @q9stack/design-system.",
    "Accounts and workspaces are already wired. When the product needs them, use the helpers in apps/web/src/lib and the Convex functions in packages/convex.",
  ],
};

/** Keeps the punctuation of a path in place inside right-to-left text. */
const ltr = (path: string): string => `\u2066${path}\u2069`;

export const ar: CopyCatalog = {
  locale: "ar",
  direction: "rtl",
  appTitle: "q9stack",
  dismiss: "إغلاق",
  errorTitle: "تعذّر تحميل هذه الصفحة",
  errorDescription: "حدث خطأ من جانبنا. حاول مرة أخرى بعد قليل.",
  retryAction: "حاول مرة أخرى",
  notFoundTitle: "الصفحة غير موجودة",
  notFoundDescription: "قد يكون الرابط قديمًا أو نُقلت الصفحة.",
  notFoundAction: "الذهاب إلى الصفحة الرئيسية",
  promptTitle: "هذه الصفحة فارغة عن قصد",
  promptParagraphs: [
    "استبدلها بواجهة منتجك الخاصة. صمّم تلك الواجهة من الصفر حول ما يقدّمه المنتج، فلا يوجد تخطيط جاهز لتبني عليه.",
    `اقرأ ${ltr("AGENTS.md")} و${ltr("docs/philosophy.md")} أولًا، واكتب ما هو المنتج وكيف ينبغي أن يكون الإحساس به. اتبع ${ltr(".agents/skills/ui-sdk/SKILL.md")} عند بناء الواجهة، وركّبها من ${ltr("@q9stack/design-system")}.`,
    `الحسابات ومساحات العمل موصولة مسبقًا. عندما يحتاج إليها المنتج، استخدم الأدوات المساعدة في ${ltr("apps/web/src/lib")} ودوال Convex في ${ltr("packages/convex")}.`,
  ],
};
