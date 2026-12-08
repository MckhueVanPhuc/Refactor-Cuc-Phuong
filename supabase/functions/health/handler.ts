// Edge `health`: /livez & /readyz probes theo chuẩn HTTP status & IETF Health Check draft
// (DBIZ3 Slide 16; performance-observability-plan.md Giai đoạn 2.1).
// Không bao giờ trả 200 kèm "status":"fail", và không bao giờ lộ secret hay URL nội bộ trong body.
import { json, preflight } from '../_shared/cors.ts';
import { createLogger, extractCorrelation, sanitizeError, type Logger } from '../_shared/logger.ts';
import { defaultTelemetry, type TelemetryReporter } from '../_shared/telemetry.ts';

export const READINESS_TIMEOUT_MS = 2000;

export type Deps = {
  hasRequiredConfig(): boolean;
  checkDatabase(signal: AbortSignal): Promise<'pass' | 'unavailable' | 'timeout'>;
  logger?: Logger;
  telemetry?: TelemetryReporter;
};

const SERVICE = 'health';

function resolveProbe(req: Request): 'livez' | 'readyz' | 'unknown' {
  const url = new URL(req.url);
  const queryProbe = url.searchParams.get('probe');
  if (queryProbe === 'livez') return 'livez';
  if (queryProbe === 'readyz') return 'readyz';
  const path = url.pathname.replace(/\/+$/, '');
  if (path.endsWith('/livez')) return 'livez';
  if (path.endsWith('/readyz') || path.endsWith('/health') || path === '') return 'readyz';
  return 'unknown';
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const correlation = extractCorrelation(req);
  if (req.method === 'OPTIONS') return preflight(correlation);

  const startTimeMs = Date.now();
  const logger = deps.logger ?? createLogger(SERVICE, correlation);
  const telemetry = deps.telemetry ?? defaultTelemetry;
  const probe = resolveProbe(req);
  const route = probe === 'livez' ? '/health/livez' : '/health/readyz';

  const finish = (status: number, body: unknown): Response => {
    const endTimeMs = Date.now();
    telemetry.record({
      service: SERVICE,
      method: req.method,
      route,
      status,
      startTimeMs,
      endTimeMs,
      correlation,
    });
    return json(status, body, correlation);
  };

  const durationMs = () => Date.now() - startTimeMs;

  if (req.method !== 'GET') {
    logger.warn('Method not allowed on health endpoint', { route, status: 405, duration_ms: durationMs() });
    return finish(405, { status: 'fail' });
  }

  if (probe === 'unknown') {
    logger.warn('Unknown health probe path', { route, status: 404, duration_ms: durationMs() });
    return finish(404, { status: 'fail' });
  }

  // Liveness: kiểm tra tiến trình còn sống, không gọi DB hay dịch vụ ngoài
  if (probe === 'livez') {
    logger.debug('Liveness probe passed', { route: '/health/livez', status: 200, duration_ms: durationMs() });
    return finish(200, { status: 'pass' });
  }

  // Readiness: kiểm tra biến môi trường bắt buộc và DB với timeout <= 2 s
  if (!deps.hasRequiredConfig()) {
    const checks = { config: 'missing' };
    logger.error('Readiness probe failed: missing required config', {
      route: '/health/readyz',
      status: 503,
      checks,
      duration_ms: durationMs(),
    });
    return finish(503, { status: 'fail', checks });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), READINESS_TIMEOUT_MS);

  try {
    const dbResult = await Promise.race([
      deps.checkDatabase(controller.signal),
      new Promise<'timeout'>((resolve) => {
        controller.signal.addEventListener('abort', () => resolve('timeout'), { once: true });
      }),
    ]);

    if (dbResult === 'pass') {
      logger.info('Readiness probe passed', { route: '/health/readyz', status: 200, duration_ms: durationMs() });
      return finish(200, { status: 'pass' });
    }

    const checks = { database: dbResult };
    logger.error('Readiness probe failed: database check failed', {
      route: '/health/readyz',
      status: 503,
      checks,
      duration_ms: durationMs(),
    });
    return finish(503, { status: 'fail', checks });
  } catch (error) {
    const safeError = sanitizeError(error);
    const checks = { database: 'unavailable' };
    logger.error('Readiness probe error', {
      route: '/health/readyz',
      status: 503,
      checks,
      duration_ms: durationMs(),
      error: safeError,
    });
    telemetry.captureException({ service: SERVICE, route: '/health/readyz', status: 503, correlation, error });
    return finish(503, { status: 'fail', checks });
  } finally {
    clearTimeout(timer);
  }
}
