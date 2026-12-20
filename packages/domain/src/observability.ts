type LogLevel = "debug" | "info" | "warn" | "error";

type LogContext = Readonly<Record<string, unknown>>;

interface SerializedError {
  readonly name: string;
  readonly message: string;
  readonly stack?: string | undefined;
  readonly code?: string | number | undefined;
  readonly cause?: SerializedError | undefined;
}

/** One structured line. Every field is already redacted and safe to pass to JSON.stringify. */
export interface LogRecord {
  readonly ts: string;
  readonly level: LogLevel;
  readonly event: string;
  readonly service: string;
  readonly release?: string | undefined;
  readonly requestId?: string | undefined;
  readonly context?: unknown;
  readonly error?: SerializedError | undefined;
}

/** Where records go. It runs inline with the request, so it must not throw or block. */
export type LogSink = (record: LogRecord) => void;

export interface Observer {
  readonly log: (level: LogLevel, event: string, context?: LogContext) => void;
  readonly reportError: (event: string, error: unknown, context?: LogContext) => void;
}

const REDACTED = "[redacted]";
const MAX_TEXT_LENGTH = 4000;
const MAX_CONTEXT_DEPTH = 5;
const MAX_CAUSE_DEPTH = 3;

const SECRET_TERMS =
  "authorization|cookie|token|secret|passw(?:or)?d|api[-_]?key|private[-_]?key|credential|session[-_]?id";
const SECRET_KEY = new RegExp(SECRET_TERMS, "i");
const COOKIE_HEADER = /(cookie["']?\s*[=:]\s*)[^\n]+/gi;
const AUTH_SCHEME = /\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi;
const SECRET_ASSIGNMENT = new RegExp(
  `((?:${SECRET_TERMS})[\\w-]*["']?\\s*[=:]\\s*)(?:"[^"]*"?|'[^']*'?|[^\\s"'&,;]+)`,
  "gi",
);

/** Error messages quote headers, URLs, and arguments, so secrets are masked inside text too. */
const redactText = (text: string): string => {
  const masked = text
    .slice(0, MAX_TEXT_LENGTH)
    .replace(COOKIE_HEADER, `$1${REDACTED}`)
    .replace(AUTH_SCHEME, `$1 ${REDACTED}`)
    .replace(SECRET_ASSIGNMENT, `$1${REDACTED}`);
  return text.length > MAX_TEXT_LENGTH ? `${masked}... [truncated]` : masked;
};

const redactObject = (value: object, depth: number): unknown => {
  if (value instanceof Date) return value.toJSON();
  if (value instanceof Error) return serializeError(value);
  if (depth >= MAX_CONTEXT_DEPTH) return "[nested]";
  if (Array.isArray(value)) return value.map((entry) => redact(entry, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      SECRET_KEY.test(key) ? REDACTED : redact(entry, depth + 1),
    ]),
  );
};

const redact = (value: unknown, depth = 0): unknown => {
  if (typeof value === "string") return redactText(value);
  if (typeof value === "bigint") return value.toString();
  return typeof value === "object" && value !== null ? redactObject(value, depth) : value;
};

const readField = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;

/** Typed failures carry `code` on the error itself, and a ConvexError carries it in `data`. */
const readCode = (error: unknown): string | number | undefined =>
  [readField(error, "code"), readField(readField(error, "data"), "code")].find(
    (code) => typeof code === "string" || typeof code === "number",
  );

const serializeError = (error: unknown, depth = 0): SerializedError => {
  const code = readCode(error);
  if (!(error instanceof Error)) {
    const thrown = redact(error);
    const message = typeof thrown === "string" ? thrown : redactText(JSON.stringify(thrown) ?? "");
    return { name: "NonError", message, code };
  }
  return {
    name: error.name,
    message: redactText(error.message),
    stack: error.stack === undefined ? undefined : redactText(error.stack),
    code,
    cause:
      error.cause === undefined || depth >= MAX_CAUSE_DEPTH
        ? undefined
        : serializeError(error.cause, depth + 1),
  };
};

/** Binds a sink to the fields every record shares. Cheap enough to create once per request. */
export const createObserver = ({
  sink,
  ...origin
}: Pick<LogRecord, "service" | "release" | "requestId"> & { readonly sink: LogSink }): Observer => {
  const emit = (
    level: LogLevel,
    event: string,
    context: LogContext | undefined,
    error?: SerializedError,
  ) =>
    sink({
      ts: new Date().toISOString(),
      level,
      event,
      ...origin,
      context: redact(context),
      error,
    });
  return {
    log: (level, event, context) => emit(level, event, context),
    reportError: (event, error, context) => emit("error", event, context, serializeError(error)),
  };
};
