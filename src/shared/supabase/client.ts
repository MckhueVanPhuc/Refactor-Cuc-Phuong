import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { createCorrelatedFetch } from '../observability/correlation';

/**
 * Tạo Supabase client cho trình duyệt. Chỉ dùng publishable key; secret key không bao giờ
 * vào bundle (environment.md §4, §7). Data API chỉ mở schema `api` (Physical §3, §9).
 * Mọi request đều gắn `x-request-id` và W3C `traceparent` để nối vết từ trình duyệt sang backend.
 */
export function createSupabaseClient(): SupabaseClient<any, 'api'> {
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    db: { schema: 'api' },
    auth: { persistSession: true, autoRefreshToken: true },
    global: { fetch: createCorrelatedFetch() },
  });
}
