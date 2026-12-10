// Metric RED qua OTLP và chạy nền bằng EdgeRuntime.waitUntil (báo cáo hiệu năng 2026-12-08 §8.4 P6).
import { deepStrictEqual as assertEquals, ok as assert } from 'node:assert/strict';
import {
  buildOtlpMetricsPayload,
  exportOtlpMetrics,
  otlpHeaders,
  recordHttpMetric,
  resetMetricsForTest,
  runInBackground,
  toOtlpBucketCounts,
} from './telemetry.ts';

const env = (values: Record<string, string>) => (name: string) => values[name];

Deno.test('toOtlpBucketCounts: bucket cộng dồn → từng bucket, thêm bucket tràn', () => {
  assertEquals(toOtlpBucketCounts([1, 3, 3, 5], 6), [1, 2, 0, 2, 1]);
  assertEquals(toOtlpBucketCounts([], 2), [2]);
});

Deno.test('otlpHeaders: cặp Ten=gia tri cách nhau bằng dấu phẩy, luôn có content-type', () => {
  assertEquals(otlpHeaders('Authorization=Basic abc==, X-Scope=t1'), {
    'content-type': 'application/json',
    Authorization: 'Basic abc==',
    'X-Scope': 't1',
  });
  assertEquals(otlpHeaders(undefined), { 'content-type': 'application/json' });
});

Deno.test('buildOtlpMetricsPayload: tên Prometheus, cộng dồn, nhãn ít giá trị, route lạ gộp /other', () => {
  resetMetricsForTest();
  recordHttpMetric({ method: 'get', route: '/health/readyz', status: 200, durationSeconds: 0.04 });
  recordHttpMetric({ method: 'GET', route: '/health/readyz', status: 200, durationSeconds: 0.2 });
  recordHttpMetric({ method: 'POST', route: '/q/abc-123', status: 503, durationSeconds: 3 });
  const payload = buildOtlpMetricsPayload('health', env({ APP_ENV: 'production' }), 1_800_000_000_000);
  const resource = payload.resourceMetrics[0]!;
  const attrs = Object.fromEntries(resource.resource.attributes.map((a) => [a.key, a.value.stringValue]));
  assertEquals(attrs['service.name'], 'health');
  assertEquals(attrs['deployment.environment.name'], 'production');
  assert(attrs['service.instance.id'] && attrs['service.instance.id'].length > 10);

  const [counter, histogram] = resource.scopeMetrics[0]!.metrics as unknown as [
    { name: string; sum: { aggregationTemporality: number; isMonotonic: boolean; dataPoints: { attributes: { key: string; value: { stringValue: string } }[]; asInt: string }[] } },
    { name: string; histogram: { aggregationTemporality: number; dataPoints: { count: string; bucketCounts: string[]; explicitBounds: number[] }[] } },
  ];
  assertEquals(counter.name, 'http_requests_total');
  assertEquals(counter.sum.aggregationTemporality, 2);
  assertEquals(counter.sum.isMonotonic, true);
  const points = counter.sum.dataPoints.map((p) => [Object.fromEntries(p.attributes.map((a) => [a.key, a.value.stringValue])), p.asInt]);
  assertEquals(points, [
    [{ method: 'GET', route: '/health/readyz', status: '200' }, '2'],
    [{ method: 'POST', route: '/other', status: '503' }, '1'],
  ]);
  // Không nhãn nào mang id, URL đầy đủ hay request_id
  for (const p of counter.sum.dataPoints) assertEquals(p.attributes.map((a) => a.key), ['method', 'route', 'status']);

  assertEquals(histogram.name, 'http_request_duration_seconds');
  assertEquals(histogram.histogram.aggregationTemporality, 2);
  const readyz = histogram.histogram.dataPoints[0]!;
  assertEquals(readyz.count, '2');
  assertEquals(readyz.bucketCounts.length, readyz.explicitBounds.length + 1);
  assertEquals(readyz.bucketCounts.reduce((n, c) => n + Number(c), 0), 2);
  resetMetricsForTest();
});

Deno.test('exportOtlpMetrics: gửi tới /v1/metrics kèm header; không có endpoint thì không gọi', async () => {
  resetMetricsForTest();
  recordHttpMetric({ method: 'GET', route: '/health/livez', status: 200, durationSeconds: 0.01 });
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  const fakeFetch = ((url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: String(init.body) });
    return Promise.resolve(new Response(null, { status: 200 }));
  }) as unknown as typeof fetch;

  await exportOtlpMetrics({ service: 'health' }, fakeFetch, env({}));
  assertEquals(calls.length, 0);

  await exportOtlpMetrics(
    { service: 'health' },
    fakeFetch,
    env({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://otlp.example/otlp/', OTEL_EXPORTER_OTLP_HEADERS: 'Authorization=Basic xyz' }),
  );
  assertEquals(calls.length, 1);
  assertEquals(calls[0]!.url, 'https://otlp.example/otlp/v1/metrics');
  assertEquals(calls[0]!.headers.Authorization, 'Basic xyz');
  assert(calls[0]!.body.includes('http_requests_total'));
  resetMetricsForTest();
});

Deno.test('exportOtlpMetrics: lỗi mạng không ném ra ngoài', async () => {
  const failing = (() => Promise.reject(new Error('network'))) as unknown as typeof fetch;
  await exportOtlpMetrics({ service: 'health' }, failing, env({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://otlp.example' }));
});

Deno.test('runInBackground: dùng EdgeRuntime.waitUntil khi có; tác vụ lỗi không làm hỏng gì', async () => {
  const waited: Promise<unknown>[] = [];
  runInBackground(Promise.reject(new Error('boom')), { waitUntil: (task) => waited.push(task) });
  assertEquals(waited.length, 1);
  assertEquals(await waited[0], undefined);
  // Không có runtime: vẫn chạy, không ném
  runInBackground(Promise.resolve('ok'), undefined);
});

Deno.test('exportOtlpTrace: span gốc (không parentSpanId), span cha ghi vào app.parent_span_id', async () => {
  const { exportOtlpTrace } = await import('./telemetry.ts');
  const bodies: string[] = [];
  const fakeFetch = ((url: string, init: RequestInit) => {
    bodies.push(`${url} ${String(init.body)}`);
    return Promise.resolve(new Response(null, { status: 200 }));
  }) as unknown as typeof fetch;
  await exportOtlpTrace(
    {
      service: 'health',
      method: 'GET',
      route: '/health/readyz',
      status: 200,
      startTimeMs: 1_800_000_000_000,
      endTimeMs: 1_800_000_000_050,
      correlation: {
        requestId: 'req-1',
        traceId: '0af7651916cd43dd8448eb211c80319c',
        parentSpanId: 'b7ad6b7169203331',
        spanId: '1683a1f975214f60',
        traceparent: '00-0af7651916cd43dd8448eb211c80319c-1683a1f975214f60-01',
      },
    },
    fakeFetch,
    env({ OTEL_EXPORTER_OTLP_ENDPOINT: 'https://otlp.example/otlp' }),
  );
  assertEquals(bodies.length, 1);
  assert(bodies[0]!.startsWith('https://otlp.example/otlp/v1/traces '));
  const payload = JSON.parse(bodies[0]!.slice(bodies[0]!.indexOf(' ') + 1));
  const span = payload.resourceSpans[0].scopeSpans[0].spans[0];
  assertEquals(span.parentSpanId, undefined);
  assertEquals(span.traceId, '0af7651916cd43dd8448eb211c80319c');
  assertEquals(span.name, 'GET /health/readyz');
  assert(span.attributes.some((a: { key: string; value: { stringValue?: string } }) => a.key === 'app.parent_span_id' && a.value.stringValue === 'b7ad6b7169203331'));
});
