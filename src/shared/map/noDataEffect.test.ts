// BR-MAP-01 (bản đồ chỉ đọc M02, không ghi dữ liệu nghiệp vụ) và FR-MAP-012 (tọa độ GPS không lưu, không log, không gửi)
// (specs/015-park-map tasks T009). Quét mã nguồn lõi `src/shared/map/` và host `src/app/map/`.
import { describe, expect, it } from 'vitest';

const shared = import.meta.glob<string>('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
const host = import.meta.glob<string>('../../app/map/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });

const production = (files: Record<string, string>, prefix: string) =>
  Object.entries(files)
    .filter(([path]) => !/\.test\.tsx?$/.test(path))
    .map(([path, source]) => [`${prefix}${path.replace(/^(\.\/|\.\.\/\.\.\/app\/map\/)/, '')}`, source] as const);

const files = [...production(shared, 'shared/map/'), ...production(host, 'app/map/')];
const importsOf = (source: string) => [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);

// Chỉ các file lưu trạng thái giao diện (vị trí bong bóng, điểm đã xem, điểm quét cục bộ, cờ hỏi GPS 1 lần) và bảng mã QR công khai chạm localStorage
const LOCAL_STORAGE_ALLOWED = new Set([
  'shared/map/seenVisits.ts',
  'shared/map/fabStorage.ts',
  'shared/map/freeScans.ts',
  'shared/map/qrIndex.ts',
  'shared/map/gpsPrompt.ts',
]);
// Chỉ kho ảnh điểm dừng công khai dùng Cache Storage (OD-MAP-20); tọa độ GPS không bao giờ vào đây (kiểm ở SINK)
const CACHE_STORAGE_ALLOWED = new Set(['app/map/photoStore.ts']);
// Chỉ nguồn PMTiles tải file bản đồ tĩnh `/assets/map/...` (R-02) và bộ chọn style Hybrid tải style OpenFreeMap khi online (OD-MAP-24)
const FETCH_ALLOWED = new Set(['shared/map/pmtilesSource.ts', 'app/map/hybridStyle.ts']);

const FORBIDDEN_API = [/\bindexedDB\b/, /\bDexie\b/, /\.table\(/, /\.transaction\(/, /\bsessionStorage\b/, /\bsendBeacon\b/, /\bXMLHttpRequest\b/];
const FORBIDDEN_IMPORT = [/shared\/db\//, /shared\/supabase\//, /shared\/observability\//, /@supabase\//, /@sentry\//, /app\/analytics\//, /@vercel\/analytics/, /@vercel\/speed-insights/, /modules\/m02\/storage\/(?!readers)/];
const COORDINATE = /\b(coords|latitude|longitude|GeolocationPosition)\b/;
const SINK = /\b(localStorage|sessionStorage|caches|console\.|captureException|captureMessage|addBreadcrumb)\b/;

describe('Park Map chỉ đọc, không gửi tọa độ ra ngoài', () => {
  it('có mã nguồn để quét', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('không ghi IndexedDB/Dexie, không mạng ngoài, không analytics', () => {
    const offenders = files.flatMap(([path, source]) => FORBIDDEN_API.filter((re) => re.test(source)).map((re) => `${path}: ${re}`));
    expect(offenders).toEqual([]);
  });

  it('không import tầng dữ liệu, hàm ghi của M02, Supabase, Sentry hay analytics', () => {
    const offenders = files.flatMap(([path, source]) =>
      importsOf(source)
        .filter((specifier) => FORBIDDEN_IMPORT.some((re) => re.test(specifier)))
        .map((specifier) => `${path} → ${specifier}`),
    );
    expect(offenders).toEqual([]);
  });

  it('chỉ photoStore.ts dùng Cache Storage', () => {
    const offenders = files.filter(([path, source]) => /\bcaches\b/.test(source) && !CACHE_STORAGE_ALLOWED.has(path));
    expect(offenders.map(([path]) => path)).toEqual([]);
  });

  it('chỉ các file trong danh sách cho phép dùng localStorage', () => {
    const offenders = files.filter(([path, source]) => /\blocalStorage\b/.test(source) && !LOCAL_STORAGE_ALLOWED.has(path));
    expect(offenders.map(([path]) => path)).toEqual([]);
  });

  it('chỉ pmtilesSource.ts và hybridStyle.ts gọi fetch', () => {
    const offenders = files.filter(([path, source]) => /\bfetch\(/.test(source) && !FETCH_ALLOWED.has(path));
    expect(offenders.map(([path]) => path)).toEqual([]);
  });

  it('file đụng tới tọa độ GPS không lưu storage, không console, không Sentry (FR-MAP-012)', () => {
    const offenders = files.filter(([, source]) => COORDINATE.test(source) && SINK.test(source));
    expect(offenders.map(([path]) => path)).toEqual([]);
  });
});
