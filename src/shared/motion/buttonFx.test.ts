// Hiệu ứng nút T3 (design-system §4.3.1a; CHG-AUDIO-2026-12-07-02): đúng năm nút, chỉ khi có trang trí, không animate bóng.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src', 'shared', 'motion', 'ButtonFx.module.css'), 'utf-8');

const moduleSources = import.meta.glob<string>('../../modules/**/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('hiệu ứng nút', () => {
  it('chỉ áp cho năm nút và vạch vàng của thanh tiến trình đã chốt', () => {
    const uses = Object.entries(moduleSources)
      .filter(([path]) => !/\.test\.tsx$/.test(path))
      .flatMap(([path, source]) => [...source.matchAll(/buttonFx\.(float|shine)/g)].map((m) => `${path.replace('../../modules/', '')}:${m[1]}`))
      .sort();
    expect(uses).toEqual([
      'm01/catalog/CatalogPage.tsx:float',
      'm01/catalog/CatalogPage.tsx:shine',
      'm01/recommendation/RecommendPage.tsx:shine',
      'm01/route-detail/StartPanel.tsx:float',
      'm01/route-detail/StartPanel.tsx:shine',
      'm02/end/EndPage.tsx:float',
      'm02/end/EndPage.tsx:shine',
      'm02/journey/RouteJourneyMap.tsx:shine',
      'm02/session/TripPage.tsx:float',
    ]);
  });

  it('animation chỉ chạy dưới data-decor="on" và với nút không bị khóa', () => {
    const withAnimation = css.match(/[^}]*\{[^}]*animation:[^}]*\}/g) ?? [];
    expect(withAnimation).toHaveLength(2);
    for (const block of withAnimation) expect(block).toMatch(/:root\[data-decor='on'\] \.\w+:not\(:disabled\)/);
  });

  it('không animate box-shadow hay transform (giữ phản hồi nhấn, §4.3.2)', () => {
    const keyframes = css.match(/@keyframes[\s\S]*?\n\}/g) ?? [];
    expect(keyframes).toHaveLength(2);
    for (const block of keyframes) {
      expect(block).not.toMatch(/box-shadow|transform|filter/);
    }
  });
});
