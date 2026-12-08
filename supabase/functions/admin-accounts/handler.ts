// Edge `admin-accounts`: invite / resend / link (tasks M03 T178; auth-account-contract §2.2–2.3, §3).
// Logic thuần, không gọi mạng: index.ts nối các dependency thật (Auth Admin, RPC service_role) vào đây.
// Body trả về chỉ có `result`; không bao giờ có token, secret, user id hay lỗi thô của provider (BR-M03-L10).
import { json, preflight } from '../_shared/cors.ts';
import { createLogger, extractCorrelation, sanitizeError, type Logger } from '../_shared/logger.ts';
import { defaultTelemetry, type TelemetryReporter } from '../_shared/telemetry.ts';

export type CallerUser = { id: string; email: string };
export type CurrentAdmin = { email: string; role: string; status: string } | null;
type Prepared = { result: 'CREATED' | 'PENDING' | 'INVALID_EMAIL' | 'EMAIL_TAKEN' | 'FORBIDDEN' | 'FAILED'; email?: string };

export type Deps = {
  /** Người dùng của JWT (provider xác minh chữ ký, hạn, phiên); null nếu không hợp lệ */
  getUser(token: string): Promise<CallerUser | null>;
  /** `api.get_current_admin` gọi bằng JWT của người gọi; 'UNAUTHORIZED' khi PostgREST từ chối JWT */
  currentAdmin(token: string): Promise<CurrentAdmin | 'UNAUTHORIZED'>;
  prepareInvitation(actorUserId: string, email: string, role: string | null): Promise<Prepared>;
  recordAccountEvent(actorUserId: string, action: string, email: string, outcome: 'SUCCESS' | 'FAILURE'): Promise<void>;
  linkInvitation(userId: string, email: string): Promise<'LINKED' | 'LINK_REJECTED'>;
  /** Auth Admin `inviteUserByEmail`; false khi provider từ chối */
  inviteUserByEmail(email: string, redirectTo: string | undefined): Promise<boolean>;
  logger?: Logger;
  telemetry?: TelemetryReporter;
};

const ROUTE = '/admin-accounts';
const SERVICE = 'admin-accounts';
const PREPARE_STATUS: Record<string, number> = { INVALID_EMAIL: 400, EMAIL_TAKEN: 409, FORBIDDEN: 403, FAILED: 400 };

function bearer(req: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '');
  return match ? match[1]! : null;
}

async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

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
    return finish(405, { result: 'FAILED' });
  }

  const token = bearer(req);
  if (!token) {
    logger.warn('Missing bearer token', { route: ROUTE, status: 401, reason: 'MISSING_TOKEN', duration_ms: durationMs() });
    return finish(401, {});
  }

  try {
    const user = await deps.getUser(token);
    if (!user) {
      logger.warn('Invalid or expired token', { route: ROUTE, status: 401, reason: 'INVALID_TOKEN', duration_ms: durationMs() });
      return finish(401, {});
    }

    const body = await readBody(req);
    const action = body?.action;

    if (action === 'link') {
      const result = await deps.linkInvitation(user.id, user.email);
      const status = result === 'LINKED' ? 200 : 422;
      if (status === 200) {
        logger.info('Account invitation linked', { route: ROUTE, status, action: 'link', outcome: result, duration_ms: durationMs() });
      } else {
        logger.warn('Account link rejected', { route: ROUTE, status, action: 'link', outcome: result, duration_ms: durationMs() });
      }
      return finish(status, { result });
    }
    if (action !== 'invite' && action !== 'resend') {
      logger.warn('Invalid admin-accounts action', { route: ROUTE, status: 400, reason: 'INVALID_ACTION', duration_ms: durationMs() });
      return finish(400, { result: 'FAILED' });
    }

    const email = typeof body?.email === 'string' ? body.email : '';
    const role = action === 'invite' ? (typeof body?.role === 'string' ? body.role : '') : null;
    let auditAction = action === 'invite' ? 'ACCOUNT_INVITED' : 'ACCOUNT_INVITE_RESENT';

    // Quyền đọc từ app.current_admin() với JWT của người gọi (phiên còn sống, ACTIVE), không từ metadata của JWT
    const admin = await deps.currentAdmin(token);
    if (admin === 'UNAUTHORIZED') {
      logger.warn('Session unauthorized by database', { route: ROUTE, status: 401, action: auditAction, reason: 'UNAUTHORIZED', duration_ms: durationMs() });
      return finish(401, {});
    }
    if (admin?.role !== 'REVIEWER') {
      await deps.recordAccountEvent(user.id, auditAction, email, 'FAILURE');
      logger.warn('Access denied: reviewer role required', { route: ROUTE, status: 403, action: auditAction, outcome: 'FAILURE', duration_ms: durationMs() });
      return finish(403, { result: 'FORBIDDEN' });
    }

    const prepared = await deps.prepareInvitation(user.id, email, role);
    if (prepared.result !== 'CREATED' && prepared.result !== 'PENDING') {
      await deps.recordAccountEvent(user.id, auditAction, email, 'FAILURE');
      const status = PREPARE_STATUS[prepared.result] ?? 400;
      logger.warn('Invitation validation failed', { route: ROUTE, status, action: auditAction, outcome: 'FAILURE', reason: prepared.result, duration_ms: durationMs() });
      return finish(status, { result: prepared.result });
    }
    // Mời một tài khoản đang chờ = gửi lại (auth-account §2.2 bước 3)
    if (prepared.result === 'PENDING') auditAction = 'ACCOUNT_INVITE_RESENT';
    const normalized = prepared.email ?? email;

    const origin = req.headers.get('origin');
    const sent = await deps.inviteUserByEmail(normalized, origin ? `${origin}/admin/invitation` : undefined);
    // Lỗi provider: tài khoản vẫn INVITATION_PENDING, gửi lại là idempotent (tech-stack §5)
    await deps.recordAccountEvent(user.id, auditAction, normalized, sent ? 'SUCCESS' : 'FAILURE');
    if (!sent) {
      logger.error('Invitation email provider failed', { route: ROUTE, status: 502, action: auditAction, outcome: 'FAILURE', duration_ms: durationMs() });
      return finish(502, { result: 'INVITE_FAILED' });
    }
    const outcome = prepared.result === 'CREATED' ? 'SENT' : 'RESENT';
    logger.info('Admin invitation completed', { route: ROUTE, status: 200, action: auditAction, outcome, duration_ms: durationMs() });
    return finish(200, { result: outcome });
  } catch (error) {
    const safeError = sanitizeError(error);
    logger.error('Admin accounts request failed', { route: ROUTE, status: 500, duration_ms: durationMs(), error: safeError });
    telemetry.captureException({ service: SERVICE, route: ROUTE, status: 500, correlation, error });
    return finish(500, { result: 'FAILED' });
  }
}
