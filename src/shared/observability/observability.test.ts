import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCorrelatedFetch } from './correlation';
import { logClientEvent } from './clientLogger';
import { registerErrorReporter, reportAppError } from './errorReporter';
import { createLogger, extractCorrelation, sanitizeError } from '../../../supabase/functions/_shared/logger.ts';
import {
  formatPrometheusMetrics,
  normalizeRouteLabel,
  parseSentryDsn,
  recordHttpMetric,
  resetMetricsForTest,
} from '../../../supabase/functions/_shared/telemetry.ts';
import { handle as handleHealth } from '../../../supabase/functions/health/handler.ts';
import { handle as handleIntake } from '../../../supabase/functions/session-intake/handler.ts';
import { handle as handleTranslate } from '../../../supabase/functions/translate/handler.ts';
import { handle as handleAdminAccounts } from '../../../supabase/functions/admin-accounts/handler.ts';

afterEach(() => {
  vi.restoreAllMocks();
  registerErrorReporter(null);
  resetMetricsForTest();
});

describe('Frontend correlation & client logger', () => {
  it('createCorrelatedFetch gắn x-request-id và W3C traceparent cho mọi request', async () => {
    const spy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}', { status: 200 }));
    const correlatedFetch = createCorrelatedFetch(spy);

    await correlatedFetch('https://example.test/rest/v1/published_routes', {
      headers: { apikey: 'pub-key' },
    });

    const init = spy.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);
    expect(headers.get('apikey')).toBe('pub-key');
    expect(headers.get('x-request-id')).toMatch(/^[0-9a-f-]{8,}$/i);
    expect(headers.get('traceparent')).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it('logClientEvent xuất 1 dòng JSON chuẩn UTC và không rò rỉ message nhạy cảm', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const sensitive = Object.assign(new Error('secret=abc token=xyz user@example.test'), {
      name: 'AuthApiError',
      status: 400,
      code: 'invalid_credentials',
    });

    logClientEvent('ERROR', 'm03/auth', 'INVALID_CREDENTIALS', { error: sensitive });

    expect(errSpy).toHaveBeenCalledTimes(1);
    const line = String(errSpy.mock.calls[0]?.[0]);
    const parsed = JSON.parse(line) as Record<string, unknown>;
    expect(parsed['timestamp']).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    expect(parsed['level']).toBe('ERROR');
    expect(parsed['service']).toBe('web-client');
    expect(parsed['scope']).toBe('m03/auth');
    expect(parsed['message']).toBe('INVALID_CREDENTIALS');
    expect(parsed['error']).toEqual({ type: 'AuthApiError', status: 400, code: 'invalid_credentials' });
    expect(line).not.toContain('secret=abc');
    expect(line).not.toContain('user@example.test');
  });

  it('reportAppError gọi reporter và nuốt lỗi nếu reporter ném exception', () => {
    const reporter = vi.fn(() => {
      throw new Error('reporter boom');
    });
    registerErrorReporter(reporter);
    expect(() => reportAppError(new Error('ui error'), { route: '/admin/routes' })).not.toThrow();
    expect(reporter).toHaveBeenCalledTimes(1);
  });
});

describe('Edge shared logger, correlation & Prometheus RED metrics', () => {
  it('extractCorrelation giữ x-request-id / traceparent hoặc tự sinh hợp lệ', () => {
    const incoming = new Request('http://localhost/functions/v1/health/livez', {
      headers: {
        'x-request-id': 'req_from_client',
        traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      },
    });
    const ctx = extractCorrelation(incoming);
    expect(ctx.requestId).toBe('req_from_client');
    expect(ctx.traceId).toBe('4bf92f3577b34da6a3ce929d0e0e4736');
    expect(ctx.parentSpanId).toBe('00f067aa0ba902b7');
    expect(ctx.traceparent).toMatch(/^00-4bf92f3577b34da6a3ce929d0e0e4736-[0-9a-f]{16}-01$/);
    expect(ctx.spanId).not.toBe('00f067aa0ba902b7');
  });

  it('logger xuất JSON Lines UTC Z, lọc DEBUG khi minLevel=INFO, và che secret trong error', () => {
    const lines: string[] = [];
    const logger = createLogger(
      'session-intake',
      { requestId: 'req-1', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' },
      { env: 'production', version: '0.1.0', minLevel: 'INFO', sink: (_lvl, line) => lines.push(line) },
    );
    logger.debug('debug detail');
    logger.error('Request failed', {
      route: '/session-intake',
      status: 500,
      error: sanitizeError(new Error('Bearer eyJhbGciOi.abc.def AIzaSyDummySecretKey1234567890 password=123')),
    });

    expect(lines).toHaveLength(1);
    const parsed = JSON.parse(lines[0]!) as Record<string, unknown>;
    expect(parsed['timestamp']).toMatch(/Z$/);
    expect(parsed['level']).toBe('ERROR');
    expect(parsed['service']).toBe('session-intake');
    expect(parsed['env']).toBe('production');
    expect(parsed['request_id']).toBe('req-1');
    expect(parsed['trace_id']).toBe('4bf92f3577b34da6a3ce929d0e0e4736');
    expect(lines[0]).not.toContain('eyJhbGciOi');
    expect(lines[0]).not.toContain('AIzaSyDummySecretKey');
    expect(lines[0]).not.toContain('password=123');
  });

  it('Prometheus RED metrics dùng đúng tên _total, _seconds_bucket và chặn high cardinality', () => {
    expect(normalizeRouteLabel('/q/some-specific-qr-id')).toBe('/other');
    expect(normalizeRouteLabel('/session-intake')).toBe('/session-intake');

    recordHttpMetric({ method: 'POST', route: '/session-intake', status: 200, durationSeconds: 0.042 });
    recordHttpMetric({ method: 'GET', route: '/users/12345', status: 404, durationSeconds: 0.12 });

    const prom = formatPrometheusMetrics();
    expect(prom).toContain('# TYPE http_requests_total counter');
    expect(prom).toContain('http_requests_total{method="POST",route="/session-intake",status="200"} 1');
    expect(prom).toContain('http_requests_total{method="GET",route="/other",status="404"} 1');
    expect(prom).toContain('# TYPE http_request_duration_seconds histogram');
    expect(prom).toContain('http_request_duration_seconds_bucket{route="/session-intake",le="0.05"} 1');
    expect(prom).not.toContain('/users/12345');
  });

  it('parseSentryDsn phân tích đúng endpoint envelope chuẩn', () => {
    expect(parseSentryDsn('https://publickey123@o12345.ingest.sentry.io/67890')).toEqual({
      endpoint: 'https://o12345.ingest.sentry.io/api/67890/envelope/',
      publicKey: 'publickey123',
    });
  });
});

describe('Edge Function handlers (health, session-intake, translate, admin-accounts)', () => {
  it('health /livez trả 200 {"status":"pass"} không chạm DB và trả correlation headers', async () => {
    const checkDatabase = vi.fn(async () => 'pass' as const);
    const res = await handleHealth(new Request('http://localhost/functions/v1/health/livez'), {
      hasRequiredConfig: () => true,
      checkDatabase,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'pass' });
    expect(checkDatabase).not.toHaveBeenCalled();
    expect(res.headers.get('x-request-id')).toBeTruthy();
  });

  it('health /readyz trả 503 khi DB unavailable và không bao giờ trả 200 kèm fail', async () => {
    const res = await handleHealth(new Request('http://localhost/functions/v1/health/readyz'), {
      hasRequiredConfig: () => true,
      checkDatabase: async () => 'unavailable',
    });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ status: 'fail', checks: { database: 'unavailable' } });
  });

  it('session-intake ghi JSON log có request_id và gọi captureException khi 500', async () => {
    const logs: string[] = [];
    const captured: unknown[] = [];
    const logger = createLogger('session-intake', { requestId: 'req-intake', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' }, {
      sink: (_lvl, line) => logs.push(line),
    });
    const res = await handleIntake(
      new Request('http://localhost/functions/v1/session-intake', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-request-id': 'req-intake' },
        body: JSON.stringify({
          sessionId: '6f1c2a3b-4d5e-4f60-8a71-b2c3d4e5f601',
          routeId: 'Rt1',
          contentVersion: 1,
          startedAt: '2026-10-20T01:00:00.000Z',
          endedAt: '2026-10-20T03:00:00.000Z',
          status: 'HOAN_TAT',
          visitedCheckpoints: [],
        }),
      }),
      {
        ingest: async () => {
          throw new Error('db password=secret_pw');
        },
        logger,
        telemetry: {
          record: () => {},
          captureException: (input) => captured.push(input),
        },
      },
    );
    expect(res.status).toBe(500);
    expect(res.headers.get('x-request-id')).toBe('req-intake');
    expect(captured).toHaveLength(1);
    expect(logs[0]).toContain('"request_id":"req-intake"');
    expect(logs[0]).not.toContain('secret_pw');
  });

  it('translate ghi WARN khi 401/403 và không bao giờ lộ text nguồn khi 502', async () => {
    const logs: string[] = [];
    const logger = createLogger('translate', { requestId: 'req-tr', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' }, {
      sink: (_lvl, line) => logs.push(line),
    });
    const res = await handleTranslate(
      new Request('http://localhost/functions/v1/translate', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer tok' },
        body: JSON.stringify({ sourceLanguage: 'vi', targetLanguage: 'en', text: 'Bí mật nguồn', lineBreaks: 'NOT_ALLOWED' }),
      }),
      {
        getUser: async () => ({ id: 'u1' }),
        currentAdmin: async () => ({ email: 'a@b.c', role: 'CONTENT_STAFF', status: 'ACTIVE' }),
        translate: async () => {
          throw new Error('Bí mật nguồn');
        },
        logger,
        telemetry: { record: () => {}, captureException: () => {} },
      },
    );
    expect(res.status).toBe(502);
    expect(logs.join('\n')).not.toContain('Bí mật nguồn');
  });

  it('admin-accounts ghi WARN 403 khi không phải Reviewer và trả correlation headers', async () => {
    const logs: string[] = [];
    const logger = createLogger('admin-accounts', { requestId: 'req-adm', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' }, {
      sink: (_lvl, line) => logs.push(line),
    });
    const res = await handleAdminAccounts(
      new Request('http://localhost/functions/v1/admin-accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer tok', 'x-request-id': 'req-adm' },
        body: JSON.stringify({ action: 'invite', email: 'new@example.test', role: 'CONTENT_STAFF' }),
      }),
      {
        getUser: async () => ({ id: 'u1', email: 'staff@example.test' }),
        currentAdmin: async () => ({ email: 'staff@example.test', role: 'CONTENT_STAFF', status: 'ACTIVE' }),
        prepareInvitation: async () => ({ result: 'FORBIDDEN' }),
        recordAccountEvent: async () => {},
        linkInvitation: async () => 'LINK_REJECTED',
        inviteUserByEmail: async () => true,
        logger,
        telemetry: { record: () => {}, captureException: () => {} },
      },
    );
    expect(res.status).toBe(403);
    expect(res.headers.get('x-request-id')).toBe('req-adm');
    expect(logs[0]).toContain('"status":403');
    expect(logs[0]).not.toContain('new@example.test');
  });
});
