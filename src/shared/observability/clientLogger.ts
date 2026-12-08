// Structured JSON logger phía trình duyệt: chỉ ghi trường an toàn (scope, message, error.name/status/code),
// tuyệt đối không in raw error object, token, password, email hay body (DBIZ3 Slides 11–13; plan §1.3).

export type ClientLogLevel = 'ERROR' | 'WARN' | 'INFO';

type ErrorLike = { name?: unknown; code?: unknown; status?: unknown };

export type SafeClientErrorInfo = {
  type: string;
  status?: number;
  code?: string;
};

export function extractSafeErrorInfo(error: unknown): SafeClientErrorInfo {
  if (typeof error === 'object' && error !== null) {
    const { name, code, status } = error as ErrorLike;
    const type =
      typeof name === 'string' && name.trim() !== ''
        ? name
        : error instanceof Error
          ? error.constructor.name || 'Error'
          : 'ObjectError';
    return {
      type,
      ...(typeof status === 'number' ? { status } : {}),
      ...(typeof code === 'string' && code.trim() !== '' ? { code } : {}),
    };
  }
  return { type: typeof error === 'string' ? 'StringError' : 'UnknownError' };
}

export function logClientEvent(
  level: ClientLogLevel,
  scope: string,
  message: string,
  details?: { error?: unknown; outcome?: string },
): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'web-client',
    scope,
    message,
    ...(details?.outcome ? { outcome: details.outcome } : {}),
    ...(details?.error !== undefined ? { error: extractSafeErrorInfo(details.error) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'ERROR') {
    console.error(line);
  } else if (level === 'WARN') {
    console.warn(line);
  } else {
    console.info(line);
  }
}
