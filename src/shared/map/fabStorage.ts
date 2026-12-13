// Vị trí bong bóng bản đồ sau khi thả: mép trái/phải và tỷ lệ độ cao trong vùng kéo (spec-Map US-MAP-01.2,
// FR-MAP-002; specs/015-park-map tasks T017). Tỷ lệ thay cho px để vị trí đúng trên mọi cỡ màn và truyền qua biến CSS
// `--fab-y-pct` (research R-06). localStorage lỗi thì dùng mặc định, không ném lỗi.

export type FabSide = 'left' | 'right';
export type FabPosition = { side: FabSide; yRatio: number };

export const FAB_POSITION_KEY = 'cpq.map.fab.v1';
export const DEFAULT_FAB_POSITION: FabPosition = { side: 'right', yRatio: 0.7 };

export function clampYRatio(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_FAB_POSITION.yRatio;
  return Math.min(1, Math.max(0, value));
}

export function readFabPosition(): FabPosition {
  try {
    const raw = localStorage.getItem(FAB_POSITION_KEY);
    if (raw === null) return DEFAULT_FAB_POSITION;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return DEFAULT_FAB_POSITION;
    const { side, yRatio } = value as Record<string, unknown>;
    if ((side !== 'left' && side !== 'right') || typeof yRatio !== 'number') return DEFAULT_FAB_POSITION;
    return { side, yRatio: clampYRatio(yRatio) };
  } catch {
    return DEFAULT_FAB_POSITION;
  }
}

export function writeFabPosition(position: FabPosition): void {
  try {
    localStorage.setItem(FAB_POSITION_KEY, JSON.stringify({ side: position.side, yRatio: clampYRatio(position.yRatio) }));
  } catch {
    // Không lưu được thì lần sau về mặc định.
  }
}
