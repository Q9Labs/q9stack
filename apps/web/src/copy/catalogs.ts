import type { LocaleCode, TextDirection, WorkspaceFailure } from "@q9stack/domain";

export interface CopyCatalog {
  readonly locale: LocaleCode;
  readonly direction: TextDirection;
  readonly appTitle: string;
  readonly navLabel: string;
  readonly navOverview: string;
  readonly pageTitle: string;
  readonly switchToDark: string;
  readonly switchToLight: string;
  readonly switchLanguage: string;
  readonly dismiss: string;
  readonly errorTitle: string;
  readonly errorDescription: string;
  readonly retryAction: string;
  readonly notFoundTitle: string;
  readonly notFoundDescription: string;
  readonly notFoundAction: string;
  readonly setupTitle: string;
  readonly setupDescription: string;
  readonly sessionPending: string;
  readonly sessionUnavailable: string;
  readonly signedOutStatus: string;
  readonly signInHeading: string;
  readonly signInAction: string;
  readonly signInSwitch: string;
  readonly signUpHeading: string;
  readonly signUpAction: string;
  readonly signUpSwitch: string;
  readonly signOutAction: string;
  readonly signOutFailed: string;
  readonly personNameLabel: string;
  readonly emailLabel: string;
  readonly passwordLabel: string;
  readonly newPasswordHint: string;
  readonly credentialsRejected: string;
  readonly emailTaken: string;
  readonly accountFailed: string;
  readonly workspacesHeading: string;
  readonly workspacesEmpty: string;
  readonly workspacesUnavailable: string;
  readonly createWorkspaceHeading: string;
  readonly createWorkspaceAction: string;
  readonly workspaceCreated: string;
  readonly workspaceNameLabel: string;
  readonly workspaceNameHint: string;
  readonly workspaceHeading: string;
  readonly workspaceSlugLabel: string;
  readonly workspaceSlugPlaceholder: string;
  readonly workspaceSlugHint: string;
  readonly workspaceSlugValid: string;
  readonly checkSlugAction: string;
  readonly workspaceCreateFailed: string;
  readonly workspaceFailures: Readonly<Record<WorkspaceFailure["code"], string>>;
}

export const en: CopyCatalog = {
  locale: "en",
  direction: "ltr",
  appTitle: "q9stack",
  navLabel: "Main",
  navOverview: "Overview",
  pageTitle: "Overview",
  switchToDark: "Dark theme",
  switchToLight: "Light theme",
  switchLanguage: "العربية",
  dismiss: "Dismiss",
  errorTitle: "This page could not load",
  errorDescription: "Something went wrong on our side. Try again in a moment.",
  retryAction: "Try again",
  notFoundTitle: "Page not found",
  notFoundDescription: "The link may be old, or the page may have moved.",
  notFoundAction: "Go to overview",
  setupTitle: "Connect Convex to turn on accounts",
  setupDescription:
    "Copy .env.example to .env.local, run bun run dev:convex, then follow First run in the README.",
  sessionPending: "Checking your session",
  sessionUnavailable: "Sign-in is unavailable right now. Reload the page to try again.",
  signedOutStatus: "Signed out",
  signInHeading: "Sign in",
  signInAction: "Sign in",
  signInSwitch: "I have an account",
  signUpHeading: "Create your account",
  signUpAction: "Create account",
  signUpSwitch: "I need an account",
  signOutAction: "Sign out",
  signOutFailed: "Could not sign you out. Try again.",
  personNameLabel: "Your name",
  emailLabel: "Email",
  passwordLabel: "Password",
  newPasswordHint: "At least 8 characters.",
  credentialsRejected: "That email and password do not match an account.",
  emailTaken: "An account with this email already exists. Sign in instead.",
  accountFailed: "That did not go through. Check your connection and try again.",
  workspacesHeading: "Your workspaces",
  workspacesEmpty: "No workspaces yet. Create your first one below.",
  workspacesUnavailable: "Your workspaces could not load. Reload the page to try again.",
  createWorkspaceHeading: "New workspace",
  createWorkspaceAction: "Create workspace",
  workspaceCreated: "Workspace created",
  workspaceNameLabel: "Workspace name",
  workspaceNameHint: "Up to 80 characters.",
  workspaceHeading: "Workspace address",
  workspaceSlugLabel: "Workspace slug",
  workspaceSlugPlaceholder: "acme",
  workspaceSlugHint: "2 to 48 lowercase letters, numbers, or hyphens.",
  workspaceSlugValid: "This slug can be used.",
  checkSlugAction: "Check slug",
  workspaceCreateFailed: "The workspace was not created. Try again.",
  workspaceFailures: {
    unauthenticated: "Your session ended. Sign in again.",
    invalid_slug:
      "Use 2 to 48 lowercase letters, numbers, or hyphens, not starting or ending with a hyphen.",
    invalid_name: "Enter a name of 1 to 80 characters.",
    slug_taken: "This slug is already taken. Try another one.",
    workspace_limit: "You have reached the workspace limit.",
  },
};

export const ar: CopyCatalog = {
  locale: "ar",
  direction: "rtl",
  appTitle: "q9stack",
  navLabel: "القائمة الرئيسية",
  navOverview: "نظرة عامة",
  pageTitle: "نظرة عامة",
  switchToDark: "المظهر الداكن",
  switchToLight: "المظهر الفاتح",
  switchLanguage: "English",
  dismiss: "إغلاق",
  errorTitle: "تعذّر تحميل هذه الصفحة",
  errorDescription: "حدث خطأ من جانبنا. حاول مرة أخرى بعد قليل.",
  retryAction: "حاول مرة أخرى",
  notFoundTitle: "الصفحة غير موجودة",
  notFoundDescription: "قد يكون الرابط قديمًا أو نُقلت الصفحة.",
  notFoundAction: "الذهاب إلى النظرة العامة",
  setupTitle: "اربط Convex لتفعيل الحسابات",
  setupDescription:
    "انسخ ‎.env.example إلى ‎.env.local، ثم شغّل bun run dev:convex، ثم اتبع قسم First run في ملف README.",
  sessionPending: "جارٍ التحقق من جلستك",
  sessionUnavailable: "تسجيل الدخول غير متاح الآن. أعد تحميل الصفحة للمحاولة مرة أخرى.",
  signedOutStatus: "لم تسجّل الدخول",
  signInHeading: "تسجيل الدخول",
  signInAction: "تسجيل الدخول",
  signInSwitch: "لدي حساب",
  signUpHeading: "أنشئ حسابك",
  signUpAction: "إنشاء الحساب",
  signUpSwitch: "ليس لدي حساب",
  signOutAction: "تسجيل الخروج",
  signOutFailed: "تعذّر تسجيل خروجك. حاول مرة أخرى.",
  personNameLabel: "اسمك",
  emailLabel: "البريد الإلكتروني",
  passwordLabel: "كلمة المرور",
  newPasswordHint: "8 أحرف على الأقل.",
  credentialsRejected: "البريد الإلكتروني وكلمة المرور لا يطابقان أي حساب.",
  emailTaken: "يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول بدلًا من ذلك.",
  accountFailed: "لم تكتمل العملية. تحقّق من اتصالك وحاول مرة أخرى.",
  workspacesHeading: "مساحات عملك",
  workspacesEmpty: "لا توجد مساحات عمل بعد. أنشئ أول مساحة أدناه.",
  workspacesUnavailable: "تعذّر تحميل مساحات عملك. أعد تحميل الصفحة للمحاولة مرة أخرى.",
  createWorkspaceHeading: "مساحة عمل جديدة",
  createWorkspaceAction: "إنشاء مساحة العمل",
  workspaceCreated: "أُنشئت مساحة العمل",
  workspaceNameLabel: "اسم مساحة العمل",
  workspaceNameHint: "80 حرفًا كحد أقصى.",
  workspaceHeading: "عنوان مساحة العمل",
  workspaceSlugLabel: "الاسم المختصر لمساحة العمل",
  workspaceSlugPlaceholder: "acme",
  workspaceSlugHint: "من 2 إلى 48 حرفًا إنجليزيًا صغيرًا أو رقمًا أو شرطة.",
  workspaceSlugValid: "يمكن استخدام هذا الاسم.",
  checkSlugAction: "تحقّق من الاسم",
  workspaceCreateFailed: "لم تُنشأ مساحة العمل. حاول مرة أخرى.",
  workspaceFailures: {
    unauthenticated: "انتهت جلستك. سجّل الدخول مرة أخرى.",
    invalid_slug:
      "استخدم من 2 إلى 48 حرفًا إنجليزيًا صغيرًا أو رقمًا أو شرطة، دون أن يبدأ أو ينتهي بشرطة.",
    invalid_name: "أدخل اسمًا من 1 إلى 80 حرفًا.",
    slug_taken: "هذا الاسم مستخدم. جرّب اسمًا آخر.",
    workspace_limit: "وصلت إلى الحد الأقصى لعدد مساحات العمل.",
  },
};
