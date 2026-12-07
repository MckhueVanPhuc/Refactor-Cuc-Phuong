// Ranh giới nhạc nền (CHG-MUSIC-2026-12-07-01): không biết module hay app; M01/M02 chỉ dùng qua public entry.
import { describe, expect, it } from 'vitest';

const musicSources = import.meta.glob<string>('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
const moduleSources = import.meta.glob<string>('../../modules/{m01,m02,m03}/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const isTest = (path: string) => /\.test\.tsx?$/.test(path);
const importsOf = (source: string) => [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);

describe('kiến trúc nhạc nền', () => {
  it('phép quét thấy mã nguồn', () => {
    expect(Object.keys(musicSources)).toContain('./player.ts');
  });

  it('src/shared/music không import src/modules hay src/app', () => {
    const offenders = Object.entries(musicSources)
      .filter(([path]) => !isTest(path))
      .flatMap(([path, source]) =>
        importsOf(source)
          .filter((specifier) => /(^|\/)(modules|app)(\/|$)/.test(specifier))
          .map((specifier) => `${path} → ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });

  it('module chỉ import nhạc nền qua public entry index; M03 không dùng', () => {
    const offenders = Object.entries(moduleSources)
      .filter(([path]) => !isTest(path))
      .flatMap(([path, source]) =>
        importsOf(source)
          .filter(
            (specifier) =>
              /shared\/music(\/|$)/.test(specifier) && (!/shared\/music\/index$/.test(specifier) || path.includes('/m03/')),
          )
          .map((specifier) => `${path} → ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });
});
