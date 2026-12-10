import { z } from 'zod';

export { MEDIA_BUCKET } from './storage';

/** `true` chỉ khi build Production trên Vercel (research R-13); mọi build khác là bản thử. */
export const IS_PRODUCTION_BUILD: boolean = __IS_PRODUCTION_BUILD__;

export type AppEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
  appVersion: string;
  qrPublicBaseUrl: string;
  sentryDsn?: string;
};

// Stack Supabase local in ra 127.0.0.1, nên cả hai tên máy local đều được nhận ở build không phải Production
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

const SURROUNDING_SPACE_MESSAGE = 'không được có khoảng trắng hoặc tab ở đầu, cuối';

function baseUrl(isProductionBuild: boolean) {
  return z.string().superRefine((value, ctx) => {
    // new URL() tự bỏ khoảng trắng và tab ở hai đầu, trong khi giá trị gốc đi thẳng vào link in trên tem QR
    if (value !== value.trim()) {
      ctx.addIssue({ code: 'custom', message: SURROUNDING_SPACE_MESSAGE });
      return;
    }
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'không phải URL hợp lệ' });
      return;
    }
    if (value.endsWith('/')) {
      ctx.addIssue({ code: 'custom', message: 'không được có dấu / ở cuối' });
    }
    if (url.protocol === 'https:') return;
    if (url.protocol === 'http:' && !isProductionBuild && LOCAL_HOSTS.has(url.hostname)) return;
    ctx.addIssue({
      code: 'custom',
      message: isProductionBuild ? 'phải dùng HTTPS ở build Production' : 'chỉ nhận HTTPS hoặc http://localhost',
    });
  });
}

const required = z
  .string()
  .min(1, 'thiếu giá trị')
  .refine((value) => value === value.trim(), SURROUNDING_SPACE_MESSAGE);

function envSchema(isProductionBuild: boolean) {
  return z.object({
    VITE_SUPABASE_URL: baseUrl(isProductionBuild),
    VITE_SUPABASE_PUBLISHABLE_KEY: required,
    VITE_APP_VERSION: required,
    VITE_QR_PUBLIC_BASE_URL: baseUrl(isProductionBuild),
    // Công tắc phát hành mascot Mila (spec-Mascot OD-MAS-15; environment.md). Tùy chọn, thiếu = tắt; đọc ở
    // src/shared/mascot/flag.ts. Kiểm ở đây để giá trị sai báo lỗi khởi động như các biến khác.
    VITE_FEATURE_MASCOT: z.enum(['on', 'off']).optional(),
    // Sentry DSN (tùy chọn): chỉ dùng ở build Production để thu thập stack trace (CHG-OBS-2026-12-08-01).
    VITE_SENTRY_DSN: z.string().optional(),
  });
}

/** Đọc và kiểm các biến `VITE_*` (research R-14). Sai hoặc thiếu → lỗi khởi động nêu tên biến. */
export function parseEnv(raw: Record<string, unknown>, isProductionBuild: boolean): AppEnv {
  const result = envSchema(isProductionBuild).safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `- ${String(issue.path[0])}: ${issue.message}`);
    throw new Error(`Cấu hình ứng dụng không hợp lệ:\n${lines.join('\n')}`);
  }
  const data = result.data;
  const sentryDsn = data.VITE_SENTRY_DSN?.trim();
  return {
    supabaseUrl: data.VITE_SUPABASE_URL,
    supabasePublishableKey: data.VITE_SUPABASE_PUBLISHABLE_KEY,
    appVersion: data.VITE_APP_VERSION,
    qrPublicBaseUrl: data.VITE_QR_PUBLIC_BASE_URL,
    ...(sentryDsn ? { sentryDsn } : {}),
  };
}

// Chỉ truyền đúng các biến schema dùng, KHÔNG truyền nguyên `import.meta.env`: Vite thay từng biến được gọi tên, còn
// truyền cả object thì nhúng MỌI biến `VITE_*` vào bundle công khai — gồm `VITE_VERCEL_*` do Vercel tự thêm (tên và tài
// khoản người commit, commit message, project ID). Báo cáo hiệu năng 2026-12-08 §8.4 P3.
export const env: AppEnv = parseEnv(
  {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION,
    VITE_QR_PUBLIC_BASE_URL: import.meta.env.VITE_QR_PUBLIC_BASE_URL,
    VITE_FEATURE_MASCOT: import.meta.env.VITE_FEATURE_MASCOT,
    VITE_SENTRY_DSN: import.meta.env.VITE_SENTRY_DSN,
  },
  IS_PRODUCTION_BUILD,
);
