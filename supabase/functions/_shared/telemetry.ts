// RED Metrics (Prometheus naming & low-cardinality labels), optional OTLP HTTP push,
// and Sentry exception envelope reporting for Edge Functions
// (DBIZ3 Slides 5–8, 15, 19; performance-observability-plan.md Giai đoạn 2.2 & 3).
import { sanitizeError, type CorrelationContext, type SanitizedError } from './logger.ts';

export const ALLOWED_ROUTES = new Set([
  '/published_routes',
  '/active_journey_snapshots',
  '/session-intake',
  '/translate',
  '/admin-accounts',
  '/health/livez',
  '/health/readyz',
  '/q/[id]',
]);

export const DURATION_BUCKETS_SECONDS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.3, 0.5, 1.0, 2.5, 5.0, 10.0] as const;

export function normalizeRouteLabel(route: string): string {
  return ALLOWED_ROUTES.has(route) ? route : '/other';
}

type CounterMap = Map<string, number>;
type HistogramEntry = { buckets: number[]; sum: number; count: number };
type HistogramMap = Map<string, HistogramEntry>;

const requestCounters: CounterMap = new Map();
const durationHistograms: HistogramMap = new Map();

export function recordHttpMetric(input: { method: string; route: string; status: number; durationSeconds: number }): void {
  const method = input.method.toUpperCase();
  const route = normalizeRouteLabel(input.route);
  const status = String(input.status);
  const counterKey = `${method}|${route}|${status}`;
  requestCounters.set(counterKey, (requestCounters.get(counterKey) ?? 0) + 1);

  let hist = durationHistograms.get(route);
  if (!hist) {
    hist = { buckets: new Array<number>(DURATION_BUCKETS_SECONDS.length).fill(0), sum: 0, count: 0 };
    durationHistograms.set(route, hist);
  }
  const duration = Math.max(0, input.durationSeconds);
  for (let i = 0; i < DURATION_BUCKETS_SECONDS.length; i += 1) {
    if (duration <= DURATION_BUCKETS_SECONDS[i]!) {
      hist.buckets[i]! += 1;
    }
  }
  hist.sum += duration;
  hist.count += 1;
}

export function resetMetricsForTest(): void {
  requestCounters.clear();
  durationHistograms.clear();
}

export function formatPrometheusMetrics(): string {
  const lines: string[] = [
    '# HELP http_requests_total Total HTTP requests handled by Edge Functions.',
    '# TYPE http_requests_total counter',
  ];
  for (const [key, value] of requestCounters.entries()) {
    const [method, route, status] = key.split('|');
    lines.push(`http_requests_total{method="${method}",route="${route}",status="${status}"} ${value}`);
  }
  lines.push(
    '# HELP http_request_duration_seconds Request duration in seconds.',
    '# TYPE http_request_duration_seconds histogram',
  );
  for (const [route, hist] of durationHistograms.entries()) {
    for (let i = 0; i < DURATION_BUCKETS_SECONDS.length; i += 1) {
      lines.push(`http_request_duration_seconds_bucket{route="${route}",le="${DURATION_BUCKETS_SECONDS[i]}"} ${hist.buckets[i]}`);
    }
    lines.push(`http_request_duration_seconds_bucket{route="${route}",le="+Inf"} ${hist.count}`);
    lines.push(`http_request_duration_seconds_sum{route="${route}"} ${hist.sum.toFixed(6)}`);
    lines.push(`http_request_duration_seconds_count{route="${route}"} ${hist.count}`);
  }
  return `${lines.join('\n')}\n`;
}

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

function msToUnixNano(ms: number): string {
  return `${Math.round(ms)}000000`;
}

/** `OTEL_EXPORTER_OTLP_HEADERS` theo chuẩn OTEL: `Ten=gia tri`, nhiều header cách nhau bằng dấu phẩy. */
export function otlpHeaders(raw: string | undefined): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (raw) {
    for (const pair of raw.split(',')) {
      const idx = pair.indexOf('=');
      if (idx > 0) headers[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
  return headers;
}

type EdgeRuntimeLike = { waitUntil(task: Promise<unknown>): void };

/**
 * Chạy tác vụ gửi telemetry sau khi phản hồi đã trả về. Trên Supabase Edge, isolate có thể dừng ngay khi response
 * xong nên `void promise` có thể bị cắt giữa chừng (mất trace, metric, sự kiện Sentry); `EdgeRuntime.waitUntil` giữ
 * isolate tới khi tác vụ xong (báo cáo hiệu năng 2026-12-08 §8.4 P6). Không có EdgeRuntime (test, local) thì chạy nền.
 */
export function runInBackground(task: Promise<unknown>, runtime: EdgeRuntimeLike | undefined = edgeRuntime()): void {
  const safe = task.catch(() => undefined);
  try {
    if (runtime?.waitUntil) {
      runtime.waitUntil(safe);
      return;
    }
  } catch {
    // waitUntil không dùng được: vẫn để tác vụ tự chạy
  }
  void safe;
}

function edgeRuntime(): EdgeRuntimeLike | undefined {
  return (globalThis as { EdgeRuntime?: EdgeRuntimeLike }).EdgeRuntime;
}

export async function exportOtlpTrace(
  input: {
    service: string;
    method: string;
    route: string;
    status: number;
    startTimeMs: number;
    endTimeMs: number;
    correlation: CorrelationContext;
  },
  fetchFn: typeof fetch = fetch,
  env: EnvReader = readEnv,
): Promise<void> {
  const endpoint = env('OTEL_EXPORTER_OTLP_ENDPOINT')?.replace(/\/+$/, '');
  if (!endpoint) return;

  const route = normalizeRouteLabel(input.route);
  const environment = env('APP_ENV') ?? env('ENVIRONMENT') ?? 'local';
  const version = env('APP_VERSION') ?? '0.1.0';
  const headers = otlpHeaders(env('OTEL_EXPORTER_OTLP_HEADERS'));

  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: [
            { key: 'service.name', value: { stringValue: input.service } },
            { key: 'service.version', value: { stringValue: version } },
            { key: 'deployment.environment.name', value: { stringValue: environment } },
          ],
        },
        scopeSpans: [
          {
            scope: { name: 'cuc-phuong.edge', version },
            spans: [
              {
                traceId: input.correlation.traceId,
                spanId: input.correlation.spanId,
                // Không khai span cha: span cha thường do gateway Supabase sinh và không bao giờ được gửi tới Tempo, làm
                // trace hiện "<root span not yet received>" (Grafana 2026-12-11). Giữ traceId để tra chéo log; span cha ghi
                // vào thuộc tính `app.parent_span_id`.
                name: `${input.method.toUpperCase()} ${route}`,
                kind: 2,
                startTimeUnixNano: msToUnixNano(input.startTimeMs),
                endTimeUnixNano: msToUnixNano(input.endTimeMs),
                attributes: [
                  { key: 'http.request.method', value: { stringValue: input.method.toUpperCase() } },
                  { key: 'http.route', value: { stringValue: route } },
                  { key: 'http.response.status_code', value: { intValue: input.status } },
                  { key: 'app.request_id', value: { stringValue: input.correlation.requestId } },
                  ...(input.correlation.parentSpanId
                    ? [{ key: 'app.parent_span_id', value: { stringValue: input.correlation.parentSpanId } }]
                    : []),
                ],
                status: { code: input.status >= 500 ? 2 : 1 },
              },
            ],
          },
        ],
      },
    ],
  };

  try {
    await fetchFn(`${endpoint}/v1/traces`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Non-blocking: telemetry failure must never break request handling
  }
}

// —— Metric RED qua OTLP (báo cáo hiệu năng 2026-12-08 §8.4 P6) ——
// Mỗi isolate Edge sống ngắn và giữ số đếm riêng trong bộ nhớ: gửi ảnh chụp CỘNG DỒN của isolate (temporality
// CUMULATIVE) kèm `service.instance.id` riêng. Khi isolate mới thay isolate cũ, `rate()`/`increase()` của Prometheus
// tự xử lý reset. Tên metric viết sẵn theo Prometheus (`_total`, `_seconds`) để dashboard và alert hiện có dùng được;
// bộ chuyển OTLP → Prometheus không thêm hậu tố lần nữa khi tên đã có sẵn. Không đặt `unit` để tránh thêm hậu tố.
const INSTANCE_ID = crypto.randomUUID();
const INSTANCE_START_MS = Date.now();
const AGGREGATION_TEMPORALITY_CUMULATIVE = 2;

type EnvReader = (name: string) => string | undefined;

const str = (key: string, value: string) => ({ key, value: { stringValue: value } });

/** Đổi số đếm bucket cộng dồn (kiểu Prometheus `le`) sang số đếm từng bucket của OTLP (thêm bucket tràn cuối). */
export function toOtlpBucketCounts(cumulative: readonly number[], count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < cumulative.length; i += 1) out.push(cumulative[i]! - (i > 0 ? cumulative[i - 1]! : 0));
  out.push(count - (cumulative.length > 0 ? cumulative[cumulative.length - 1]! : 0));
  return out;
}

export function buildOtlpMetricsPayload(service: string, env: EnvReader = readEnv, nowMs: number = Date.now()) {
  const environment = env('APP_ENV') ?? env('ENVIRONMENT') ?? 'local';
  const version = env('APP_VERSION') ?? '0.1.0';
  const start = msToUnixNano(INSTANCE_START_MS);
  const time = msToUnixNano(nowMs);
  const counterPoints = [...requestCounters.entries()].map(([key, value]) => {
    const [method, route, status] = key.split('|') as [string, string, string];
    return {
      attributes: [str('method', method), str('route', route), str('status', status)],
      startTimeUnixNano: start,
      timeUnixNano: time,
      asInt: String(value),
    };
  });
  const histogramPoints = [...durationHistograms.entries()].map(([route, hist]) => ({
    attributes: [str('route', route)],
    startTimeUnixNano: start,
    timeUnixNano: time,
    count: String(hist.count),
    sum: hist.sum,
    bucketCounts: toOtlpBucketCounts(hist.buckets, hist.count).map(String),
    explicitBounds: [...DURATION_BUCKETS_SECONDS],
  }));
  return {
    resourceMetrics: [
      {
        resource: {
          attributes: [
            str('service.name', service),
            str('service.instance.id', INSTANCE_ID),
            str('service.version', version),
            str('deployment.environment.name', environment),
          ],
        },
        scopeMetrics: [
          {
            scope: { name: 'cuc-phuong.edge', version },
            metrics: [
              {
                name: 'http_requests_total',
                description: 'Total HTTP requests handled by Edge Functions.',
                sum: { aggregationTemporality: AGGREGATION_TEMPORALITY_CUMULATIVE, isMonotonic: true, dataPoints: counterPoints },
              },
              {
                name: 'http_request_duration_seconds',
                description: 'Request duration in seconds.',
                histogram: { aggregationTemporality: AGGREGATION_TEMPORALITY_CUMULATIVE, dataPoints: histogramPoints },
              },
            ],
          },
        ],
      },
    ],
  };
}

/** Gửi ảnh chụp metric của isolate tới `OTEL_EXPORTER_OTLP_ENDPOINT/v1/metrics`. Không có endpoint thì không làm gì. */
export async function exportOtlpMetrics(
  input: { service: string },
  fetchFn: typeof fetch = fetch,
  env: EnvReader = readEnv,
): Promise<void> {
  const endpoint = env('OTEL_EXPORTER_OTLP_ENDPOINT')?.replace(/\/+$/, '');
  if (!endpoint) return;
  try {
    await fetchFn(`${endpoint}/v1/metrics`, {
      method: 'POST',
      headers: otlpHeaders(env('OTEL_EXPORTER_OTLP_HEADERS')),
      body: JSON.stringify(buildOtlpMetricsPayload(input.service, env)),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Non-blocking: telemetry failure must never break request handling
  }
}

type ParsedDsn = { endpoint: string; publicKey: string };

export function parseSentryDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, '');
    if (!url.username || !projectId) return null;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      publicKey: url.username,
    };
  } catch {
    return null;
  }
}

export async function reportEdgeException(
  input: {
    service: string;
    route: string;
    status: number;
    correlation: Pick<CorrelationContext, 'requestId' | 'traceId'>;
    error: unknown;
  },
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const dsn = readEnv('SENTRY_DSN');
  if (!dsn) return;
  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const safe: SanitizedError = sanitizeError(input.error);
  const eventId = crypto.randomUUID().replaceAll('-', '');
  const sentAt = new Date().toISOString();
  const env = readEnv('APP_ENV') ?? readEnv('ENVIRONMENT') ?? 'local';
  const version = readEnv('APP_VERSION') ?? '0.1.0';
  const route = normalizeRouteLabel(input.route);

  const envelopeHeader = JSON.stringify({ event_id: eventId, sent_at: sentAt, dsn });
  const itemHeader = JSON.stringify({ type: 'event' });
  const eventPayload = JSON.stringify({
    event_id: eventId,
    timestamp: sentAt,
    platform: 'javascript',
    level: 'error',
    environment: env,
    release: version,
    server_name: input.service,
    transaction: route,
    tags: {
      service: input.service,
      route,
      status: String(input.status),
      request_id: input.correlation.requestId,
      trace_id: input.correlation.traceId,
    },
    exception: {
      values: [
        {
          type: safe.type,
          value: safe.message,
        },
      ],
    },
  });

  const envelope = `${envelopeHeader}\n${itemHeader}\n${eventPayload}`;

  try {
    await fetchFn(parsed.endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-sentry-envelope',
        'x-sentry-auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=cuc-phuong-edge/0.1.0`,
      },
      body: envelope,
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Non-blocking: error tracker failure must never mask response
  }
}

export type TelemetryReporter = {
  record(input: {
    service: string;
    method: string;
    route: string;
    status: number;
    startTimeMs: number;
    endTimeMs: number;
    correlation: CorrelationContext;
  }): void;
  captureException(input: {
    service: string;
    route: string;
    status: number;
    correlation: Pick<CorrelationContext, 'requestId' | 'traceId'>;
    error: unknown;
  }): void;
};

export const defaultTelemetry: TelemetryReporter = {
  record(input) {
    const durationSeconds = Math.max(0, (input.endTimeMs - input.startTimeMs) / 1000);
    recordHttpMetric({
      method: input.method,
      route: input.route,
      status: input.status,
      durationSeconds,
    });
    runInBackground(Promise.all([exportOtlpTrace(input), exportOtlpMetrics({ service: input.service })]));
  },
  captureException(input) {
    runInBackground(reportEdgeException(input));
  },
};
