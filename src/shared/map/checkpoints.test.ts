// Danh sách tĩnh phải trùng bảng `docs/spec/spec-Map.md` §5.3 (OD-MAP-11; specs/015-park-map tasks T018).
import { describe, expect, it } from 'vitest';
import specMap from '../../../docs/spec/spec-Map.md?raw';
import { isInsideParkBounds } from './bounds';
import { MAPPED_CHECKPOINTS, PARK_CHECKPOINTS, parkCheckpointSchema } from './checkpoints';

type SpecRow = { checkpointId: string; vi: string; en: string; lat: number | null; lng: number | null };

function specRows(): SpecRow[] {
  const section = specMap.split('### 5.3')[1]?.split('### 5.4')[0] ?? '';
  return section
    .split('\n')
    .filter((line) => /^\| \d+ \| `/.test(line))
    .map((line) => {
      const cells = line.split('|').map((cell) => cell.trim());
      const num = (cell: string) => (/^-?\d+(\.\d+)?$/.test(cell) ? Number(cell) : null);
      return { checkpointId: cells[2]!.replaceAll('`', ''), vi: cells[3]!, en: cells[4]!, lat: num(cells[5]!), lng: num(cells[6]!) };
    });
}

describe('PARK_CHECKPOINTS', () => {
  it('khớp từng dòng bảng §5.3 của spec-Map (mã, tên VI/EN, tọa độ)', () => {
    const rows = specRows();
    expect(rows).toHaveLength(17);
    expect(
      PARK_CHECKPOINTS.map((p) => ({ checkpointId: p.checkpointId, vi: p.name.vi, en: p.name.en, lat: p.position?.lat ?? null, lng: p.position?.lng ?? null })),
    ).toEqual(rows);
  });

  it('mọi dòng qua schema và mã không trùng', () => {
    for (const point of PARK_CHECKPOINTS) expect(parkCheckpointSchema.safeParse(point).success).toBe(true);
    expect(new Set(PARK_CHECKPOINTS.map((p) => p.checkpointId)).size).toBe(PARK_CHECKPOINTS.length);
  });

  it('chỉ điểm có tọa độ được vẽ, và đều nằm trong khung Vườn', () => {
    expect(MAPPED_CHECKPOINTS).toHaveLength(15);
    for (const point of MAPPED_CHECKPOINTS) expect(isInsideParkBounds(point.position)).toBe(true);
  });
});
