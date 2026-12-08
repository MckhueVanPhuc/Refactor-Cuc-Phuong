// Edge `health` — nối dependency kiểm tra env & Postgres thật vào handler.ts
// (performance-observability-plan.md Giai đoạn 2.1).
// `verify_jwt = false` trong supabase/config.toml để monitor ngoài có thể gọi /livez và /readyz.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import { createLogger } from '../_shared/logger.ts';
import { publishableKeyFromEnv } from '../_shared/publishableKey.ts';
import { type Deps, handle } from './handler.ts';

const url = Deno.env.get('SUPABASE_URL') ?? '';
const publishableKey = publishableKeyFromEnv();

if (!url || !publishableKey) {
  createLogger('health', { requestId: 'startup', traceId: '00000000000000000000000000000000' }).fatal(
    'Missing required environment configuration at startup',
    { route: '/health/readyz', reason: 'MISSING_ENV' },
  );
}

const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

const deps: Deps = {
  hasRequiredConfig: () => Boolean(url && publishableKey),
  async checkDatabase(signal) {
    try {
      const client = createClient(url, publishableKey, { auth: noSession, db: { schema: 'api' } });
      const { error } = await client
        .from('published_routes')
        .select('route_id', { head: true, count: 'exact' })
        .limit(1)
        .abortSignal(signal);
      if (signal.aborted) return 'timeout';
      return error ? 'unavailable' : 'pass';
    } catch {
      return signal.aborted ? 'timeout' : 'unavailable';
    }
  },
};

Deno.serve((req) => handle(req, deps));
