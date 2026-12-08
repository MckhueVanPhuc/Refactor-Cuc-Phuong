// Khởi tạo Sentry Error Tracker ở build Production (performance-observability-plan.md Giai đoạn 2.2).
// Tái sử dụng logic lọc URL từ redactEvent.ts: xóa query/hash trên /admin/* (tránh token mời/khôi phục),
// gộp /q/{qrIdentifier} thành /q/[id], và loại bỏ header/body/PII trước khi gửi.
import * as Sentry from '@sentry/react';
import { env, IS_PRODUCTION_BUILD } from '../../shared/config/env';
import { registerErrorReporter } from '../../shared/observability/errorReporter';
import { redactEvent } from './redactEvent';

const ADMIN_PATH = /^\/admin(\/|$)/i;
const SENSITIVE_TEXT_RE =
  /(bearer\s+\S+|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*|AIza[0-9A-Za-z_-]{20,}|(?:password|secret|token|apikey|api_key)=[^\s&;]+)/gi;

export function sanitizeSentryUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, 'https://localhost');
    if (ADMIN_PATH.test(parsed.pathname)) {
      // Giữ route để biết lỗi ở /admin/* nào (ví dụ RouteErrorPage) nhưng luôn xóa sạch query/hash chứa token
      return `${parsed.origin}${parsed.pathname}`;
    }
    const redacted = redactEvent({ url: parsed.toString() });
    return redacted ? redacted.url : `${parsed.origin}/`;
  } catch {
    return '[REDACTED_URL]';
  }
}

function scrubText(text: string): string {
  return text.replace(SENSITIVE_TEXT_RE, '[REDACTED]');
}

export function redactSentryEvent<T extends Sentry.ErrorEvent>(event: T): T | null {
  const next: Sentry.ErrorEvent = { ...event };

  if (next.request) {
    const cleanedRequest = { ...next.request };
    if (typeof cleanedRequest.url === 'string') {
      cleanedRequest.url = sanitizeSentryUrl(cleanedRequest.url);
    }
    delete cleanedRequest.query_string;
    delete cleanedRequest.cookies;
    delete cleanedRequest.data;
    if (cleanedRequest.headers) {
      const headers = { ...cleanedRequest.headers };
      delete headers['authorization'];
      delete headers['Authorization'];
      delete headers['apikey'];
      delete headers['cookie'];
      delete headers['Cookie'];
      cleanedRequest.headers = headers;
    }
    next.request = cleanedRequest;
  }

  if (next.tags && typeof next.tags['url'] === 'string') {
    next.tags = { ...next.tags, url: sanitizeSentryUrl(next.tags['url']) };
  }

  if (Array.isArray(next.breadcrumbs)) {
    next.breadcrumbs = next.breadcrumbs.map((crumb) => {
      if (!crumb.data) return crumb;
      const data = { ...crumb.data };
      if (typeof data['url'] === 'string') data['url'] = sanitizeSentryUrl(data['url']);
      if (typeof data['from'] === 'string') data['from'] = sanitizeSentryUrl(data['from']);
      if (typeof data['to'] === 'string') data['to'] = sanitizeSentryUrl(data['to']);
      return { ...crumb, data };
    });
  }

  if (next.user) {
    const { email: _email, ip_address: _ip, ...safeUser } = next.user;
    next.user = safeUser;
  }

  if (next.exception?.values) {
    next.exception = {
      ...next.exception,
      values: next.exception.values.map((val) => ({
        ...val,
        ...(typeof val.value === 'string' ? { value: scrubText(val.value) } : {}),
      })),
    };
  }

  return next as T;
}

export function startErrorTracker(): void {
  if (!env.sentryDsn) return;
  Sentry.init({
    dsn: env.sentryDsn,
    release: env.appVersion,
    environment: IS_PRODUCTION_BUILD ? 'production' : 'development',
    beforeSend: (event) => redactSentryEvent(event),
  });
  registerErrorReporter((error, context) => {
    Sentry.captureException(error, {
      tags: {
        ...(context?.route ? { route: sanitizeSentryUrl(context.route) } : {}),
        ...(context?.messageKey ? { messageKey: context.messageKey } : {}),
      },
    });
  });
}
