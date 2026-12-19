// Bộ chọn style Hybrid 2 tầng cho Park Map (spec-Map US-MAP-02, US-MAP-05, OD-MAP-24).
// Khi online: nạp nền vector OpenFreeMap `liberty` phủ toàn Việt Nam (có timeout ngắn 4 giây);
// khi offline hoặc mạng yếu/lỗi: dùng ngay `assets/map/style.json` + `cuc-phuong.pmtiles` (0 request ra ngoài khi offline).
import type { StyleSpecification } from 'maplibre-gl';
// Import trực tiếp style.json vào chunk `map-[hash].js` để tránh HTTP cache `immutable` 1 năm trên `/assets/map/style.json`
import rawMapStyle from '../../../assets/map/style.json';

export type MapMode = 'online' | 'offline';

export const ONLINE_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const ONLINE_STYLE_TIMEOUT_MS = 4000;

/** Ghép origin cho đường dẫn mẫu `{fontstack}/{range}` mà KHÔNG dùng `new URL` (vì `new URL` mã hóa `{}` thành `%7B%7D`). */
const resolveTemplateUrl = (url: string, origin: string) => (url.startsWith('/') ? `${origin}${url}` : url);

export function buildOfflineStyle(origin: string = typeof window === 'undefined' ? '' : window.location.origin): StyleSpecification {
  const base = rawMapStyle as unknown as StyleSpecification;
  return typeof base.glyphs === 'string' ? { ...base, glyphs: resolveTemplateUrl(base.glyphs, origin) } : base;
}

function isValidStyleSpecification(value: unknown): value is StyleSpecification {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate['version'] === 8 &&
    typeof candidate['sources'] === 'object' &&
    candidate['sources'] !== null &&
    Array.isArray(candidate['layers'])
  );
}

export type ResolveMapStyleOptions = {
  isOnline?: boolean;
  fetchImpl?: (input: string, init?: RequestInit) => Promise<Response>;
  timeoutMs?: number;
  origin?: string;
};

export async function resolveInitialMapStyle(
  options: ResolveMapStyleOptions = {},
): Promise<{ mode: MapMode; style: StyleSpecification }> {
  const isOnline = options.isOnline ?? (typeof navigator === 'undefined' ? false : navigator.onLine);
  const offline = () => ({ mode: 'offline' as const, style: buildOfflineStyle(options.origin) });
  if (!isOnline) return offline();

  const fetchImpl = options.fetchImpl ?? ((input: string, init?: RequestInit) => fetch(input, init));
  const timeoutMs = options.timeoutMs ?? ONLINE_STYLE_TIMEOUT_MS;
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  const timer = controller ? globalThis.setTimeout(() => controller.abort(), timeoutMs) : undefined;
  try {
    const response = await fetchImpl(ONLINE_STYLE_URL, controller ? { signal: controller.signal } : undefined);
    if (!response.ok) return offline();
    const json: unknown = await response.json();
    if (!isValidStyleSpecification(json)) return offline();
    return { mode: 'online', style: json };
  } catch {
    return offline();
  } finally {
    if (timer !== undefined) globalThis.clearTimeout(timer);
  }
}
