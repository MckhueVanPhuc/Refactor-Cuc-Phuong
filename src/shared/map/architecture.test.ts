// Ranh giới Park Map (specs/015-park-map tasks T008; research R-04; constitution II). Lõi dùng chung không biết module
// hay app; module (và UI dùng chung) chỉ chạm Park Map qua public entry `src/shared/map/index.ts`.
import { describe, expect, it } from 'vitest';

const mapSources = import.meta.glob<string>('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
const consumerSources = import.meta.glob<string>(['../../modules/{m01,m02}/**/*.{ts,tsx}', '../ui/**/*.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const isTest = (path: string) => /\.test\.tsx?$/.test(path);
const importsOf = (source: string) => [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);

describe('kiến trúc Park Map', () => {
  it('phép quét thấy mã nguồn', () => {
    expect(Object.keys(mapSources)).toContain('./index.ts');
  });

  it('src/shared/map không import src/modules hay src/app', () => {
    const offenders = Object.entries(mapSources)
      .filter(([path]) => !isTest(path))
      .flatMap(([path, source]) =>
        importsOf(source)
          .filter((specifier) => /(^|\/)(modules|app)(\/|$)/.test(specifier))
          .map((specifier) => `${path} → ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });

  it('M01, M02 và UI dùng chung chỉ import Park Map qua public entry index', () => {
    const offenders = Object.entries(consumerSources)
      .filter(([path]) => !isTest(path))
      .flatMap(([path, source]) =>
        importsOf(source)
          .filter((specifier) => /shared\/map\//.test(specifier) && !/shared\/map\/index$/.test(specifier))
          .map((specifier) => `${path} → ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });

  it('public entry không kéo maplibre-gl hay pmtiles vào chunk trang đầu (research R-05)', () => {
    const index = mapSources['./index.ts'] ?? '';
    expect(importsOf(index).filter((specifier) => /maplibre|pmtiles/i.test(specifier))).toEqual([]);
  });
});
