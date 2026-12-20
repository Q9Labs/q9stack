import * as Schema from "effect/Schema";

export { createObserver, type LogRecord, type LogSink, type Observer } from "./observability.ts";

export const ThemeMode = Schema.Literals(["light", "dark"]);
export type ThemeMode = typeof ThemeMode.Type;

export const TextDirection = Schema.Literals(["ltr", "rtl"]);
export type TextDirection = typeof TextDirection.Type;

export const LocaleCode = Schema.Literals(["en", "ar"]);
export type LocaleCode = typeof LocaleCode.Type;

export const WorkspaceSlug = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^[a-z0-9][a-z0-9-]{0,46}[a-z0-9]$/)),
  Schema.brand("WorkspaceSlug"),
);
export type WorkspaceSlug = typeof WorkspaceSlug.Type;

export const WorkspaceSummary = Schema.Struct({
  slug: WorkspaceSlug,
  name: Schema.String.pipe(
    Schema.check(Schema.isMinLength(1)),
    Schema.check(Schema.isMaxLength(80)),
  ),
});
export type WorkspaceSummary = typeof WorkspaceSummary.Type;

export const directionForLocale = (locale: LocaleCode): TextDirection =>
  locale === "ar" ? "rtl" : "ltr";

export const parseWorkspaceSlug = Schema.decodeUnknownOption(WorkspaceSlug);

const decodeWorkspaceName = Schema.decodeUnknownOption(WorkspaceSummary.fields.name);

/** Surrounding whitespace never counts toward the length and is never stored. */
export const parseWorkspaceName = (input: string) => decodeWorkspaceName(input.trim());

export const parseLocaleCode = Schema.decodeUnknownOption(LocaleCode);

/** The payload every user-facing workspace error carries from the backend to the client. */
export const WorkspaceFailure = Schema.Struct({
  code: Schema.Literals([
    "unauthenticated",
    "invalid_slug",
    "invalid_name",
    "slug_taken",
    "workspace_limit",
  ]),
  message: Schema.String,
});
export type WorkspaceFailure = typeof WorkspaceFailure.Type;

export const parseWorkspaceFailure = Schema.decodeUnknownOption(WorkspaceFailure);
