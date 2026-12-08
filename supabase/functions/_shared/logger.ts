// Shared structured JSON Lines logger & W3C Trace Context / X-Request-Id correlation helper
// (DBIZ3 Slides 11–14; performance-observability-plan.md Giai đoạn 1).

export type LogLevel = 'FATAL' | 'ERROR' | 'WARN' | 'INFO' | 'DEBUG';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  FATAL: 0,
  ERROR: 1,
  WARN: 2,
  INFO: 3,
  DEBUG: 4,
};

export type CorrelationContext = {
  requestId: string;
  traceId: string;
  parentSpanId?: string;
  spanId: string;
  traceparent: string;
};

export type SanitizedError = {
  type: string;
  message: string;
  stack?: string;
};

export type LogFields = {
  route?: string;
  status?: number;
  duration_ms?: number;
  duration_seconds?: number;
  action?: string;
  outcome?: string;
  error?: SanitizedError;
  checks?: Record<string, string>;
  reason?: string;
  upstream_status?: number;
};

const SENSITIVE_PATTERN =
  /(bearer\s+\S+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*|AIza[0-9A-Za-z_-]{20,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]+|(?:password|secret|token|apikey|api_key|authorization)=[^\s&;]+)/gi;

const URL_QUERY_HASH_PATTERN = /(https?:\/\/[^\s?#]+)[?#][^\s]*/gi;

function readEnv(name: string): string | undefined {
  try {
    const deno = (globalThis as { Deno?: { env?: { get(key: string): string | undefined } } }).Deno;
    if (deno?.env) return deno.env.get(name);
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    return proc?.env?.[name];
  } catch {
    return undefined;
  }
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const ALL_ZERO_32 = /^0{32}$/;
const ALL_ZERO_16 = /^0{16}$/;

export function parseTraceparent(header: string | null): { traceId: string; parentSpanId: string; flags: string } | null {
  if (!header) return null;
  const match = TRACEPARENT_RE.exec(header.trim());
  if (!match) return null;
  const traceId = match[1]!.toLowerCase();
  const parentSpanId = match[2]!.toLowerCase();
  const flags = match[3]!.toLowerCase();
  if (ALL_ZERO_32.test(traceId) || ALL_ZERO_16.test(parentSpanId)) return null;
  return { traceId, parentSpanId, flags };
}

const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;

export function extractCorrelation(req: Request): CorrelationContext {
  const rawRequestId = req.headers.get('x-request-id')?.trim() ?? '';
  const requestId = SAFE_REQUEST_ID_RE.test(rawRequestId) ? rawRequestId : crypto.randomUUID();
  const parsed = parseTraceparent(req.headers.get('traceparent'));
  const traceId = parsed?.traceId ?? crypto.randomUUID().replaceAll('-', '');
  const spanId = randomHex(16);
  const flags = parsed?.flags ?? '01';
  return {
    requestId,
    traceId,
    ...(parsed ? { parentSpanId: parsed.parentSpanId } : {}),
    spanId,
    traceparent: `00-${traceId}-${spanId}-${flags}`,
  };
}

export function sanitizeText(value: string, maxLength = 300): string {
  const scrubbed = value
    .replace(SENSITIVE_PATTERN, '[REDACTED]')
    .replace(URL_QUERY_HASH_PATTERN, '$1?[REDACTED]');
  return scrubbed.length > maxLength ? `${scrubbed.slice(0, maxLength)}…` : scrubbed;
}

export function sanitizeError(error: unknown): SanitizedError {
  if (error instanceof Error) {
    const out: SanitizedError = {
      type: error.name || 'Error',
      message: sanitizeText(error.message || 'Unknown error'),
    };
    if (error.stack) {
      out.stack = sanitizeText(error.stack, 1000);
    }
    return out;
  }
  return {
    type: 'UnknownError',
    message: typeof error === 'string' ? sanitizeText(error) : 'Non-error thrown',
  };
}

function configuredLogLevel(): LogLevel {
  const raw = (readEnv('LOG_LEVEL') ?? 'INFO').toUpperCase();
  if (raw === 'FATAL' || raw === 'ERROR' || raw === 'WARN' || raw === 'INFO' || raw === 'DEBUG') {
    return raw;
  }
  return 'INFO';
}

export function shouldLog(level: LogLevel, minLevel: LogLevel = configuredLogLevel()): boolean {
  return LEVEL_PRIORITY[level] <= LEVEL_PRIORITY[minLevel];
}

export type StructuredLogEntry = {
  timestamp: string;
  level: LogLevel;
  service: string;
  env: string;
  version: string;
  message: string;
  request_id: string;
  trace_id: string;
} & LogFields;

export type LoggerSink = (level: LogLevel, line: string) => void;

const defaultSink: LoggerSink = (level, line) => {
  if (level === 'FATAL' || level === 'ERROR') {
    console.error(line);
  } else if (level === 'WARN') {
    console.warn(line);
  } else {
    console.log(line);
  }
};

export type Logger = {
  log(level: LogLevel, message: string, fields?: LogFields): void;
  fatal(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  debug(message: string, fields?: LogFields): void;
};

export function createLogger(
  service: string,
  correlation: Pick<CorrelationContext, 'requestId' | 'traceId'>,
  options: { env?: string; version?: string; minLevel?: LogLevel; sink?: LoggerSink } = {},
): Logger {
  const env = options.env ?? readEnv('APP_ENV') ?? readEnv('ENVIRONMENT') ?? 'local';
  const version = options.version ?? readEnv('APP_VERSION') ?? '0.1.0';
  const sink = options.sink ?? defaultSink;

  function emit(level: LogLevel, message: string, fields: LogFields = {}) {
    if (!shouldLog(level, options.minLevel)) return;
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      service,
      env,
      version,
      message,
      request_id: correlation.requestId,
      trace_id: correlation.traceId,
      ...fields,
    };
    sink(level, JSON.stringify(entry));
  }

  return {
    log: emit,
    fatal: (message, fields) => emit('FATAL', message, fields),
    error: (message, fields) => emit('ERROR', message, fields),
    warn: (message, fields) => emit('WARN', message, fields),
    info: (message, fields) => emit('INFO', message, fields),
    debug: (message, fields) => emit('DEBUG', message, fields),
  };
}
