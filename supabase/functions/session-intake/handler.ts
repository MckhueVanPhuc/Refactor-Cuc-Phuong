// Edge `session-intake`: nhận một SessionSyncRecord của M02 (tasks M03 T195; session-intake-contract §1–§3).
// Logic thuần, không gọi mạng: index.ts nối RPC `api.ingest_session` (service_role) vào đây.
// Thứ tự: preflight → chỉ POST → body ≤ 64 KiB → JSON → Zod strict (allowlist khóa) → RPC. Body trả về chỉ có `result`.
import { json, preflight } from '../_shared/cors.ts';
import { createLogger, extractCorrelation, sanitizeError, type Logger } from '../_shared/logger.ts';
import { sessionSyncRecordSchema, type SessionSyncRecord } from '../_shared/sessionSyncRecord.ts';
import { defaultTelemetry, type TelemetryReporter } from '../_shared/telemetry.ts';

/** Trần kỹ thuật của một bản ghi (research R-25) */
export const MAX_BODY_BYTES = 64 * 1024;

export type IngestResult = 'ACCEPTED' | 'IDENTICAL' | 'CONFLICT' | 'INVALID';

export type Deps = {
  /** `api.ingest_session`; bản ghi bị DB từ chối → 'INVALID'; lỗi khác ném ra (M02 giữ PENDING và thử lại) */
  ingest(record: SessionSyncRecord): Promise<IngestResult>;
  logger?: Logger;
  telemetry?: TelemetryReporter;
};

const ROUTE = '/session-intake';
const SERVICE = 'session-intake';
const STATUS: Record<IngestResult, number> = { ACCEPTED: 200, IDENTICAL: 200, CONFLICT: 409, INVALID: 422 };

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const correlation = extractCorrelation(req);
  if (req.method === 'OPTIONS') return preflight(correlation);

  const startTimeMs = Date.now();
  const logger = deps.logger ?? createLogger(SERVICE, correlation);
  const telemetry = deps.telemetry ?? defaultTelemetry;

  const finish = (status: number, body: unknown): Response => {
    const endTimeMs = Date.now();
    telemetry.record({
      service: SERVICE,
      method: req.method,
      route: ROUTE,
      status,
      startTimeMs,
      endTimeMs,
      correlation,
    });
    return json(status, body, correlation);
  };

  const durationMs = () => Date.now() - startTimeMs;

  if (req.method !== 'POST') {
    logger.warn('Method not allowed', { route: ROUTE, status: 405, duration_ms: durationMs() });
    return finish(405, { result: 'INVALID' });
  }
  if (Number(req.headers.get('content-length') ?? '0') > MAX_BODY_BYTES) {
    logger.warn('Payload exceeds max body bytes', { route: ROUTE, status: 413, reason: 'CONTENT_LENGTH_EXCEEDED', duration_ms: durationMs() });
    return finish(413, { result: 'INVALID' });
  }

  try {
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.byteLength > MAX_BODY_BYTES) {
      logger.warn('Payload exceeds max body bytes', { route: ROUTE, status: 413, reason: 'BODY_TOO_LARGE', duration_ms: durationMs() });
      return finish(413, { result: 'INVALID' });
    }
    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      logger.warn('Invalid JSON body', { route: ROUTE, status: 422, reason: 'INVALID_JSON', duration_ms: durationMs() });
      return finish(422, { result: 'INVALID' });
    }
    // Khóa ngoài allowlist, ở gốc hay ở lượt ghé, bị từ chối ở đây (BR-M03-J01)
    const parsed = sessionSyncRecordSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn('SessionSyncRecord validation failed', { route: ROUTE, status: 422, reason: 'SCHEMA_VALIDATION_FAILED', duration_ms: durationMs() });
      return finish(422, { result: 'INVALID' });
    }
    const result = await deps.ingest(parsed.data);
    const status = STATUS[result];
    if (status === 200) {
      logger.info('Session intake completed', { route: ROUTE, status, outcome: result, duration_ms: durationMs() });
    } else {
      logger.warn('Session intake rejected', { route: ROUTE, status, outcome: result, duration_ms: durationMs() });
    }
    return finish(status, { result });
  } catch (error) {
    const safeError = sanitizeError(error);
    logger.error('Session intake failed', { route: ROUTE, status: 500, duration_ms: durationMs(), error: safeError });
    telemetry.captureException({ service: SERVICE, route: ROUTE, status: 500, correlation, error });
    return finish(500, {});
  }
}
