// FR-MAP-002 / US-MAP-01.2: bong bóng nhớ mép và độ cao sau khi thả (specs/015-park-map tasks T013).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clampYRatio, DEFAULT_FAB_POSITION, FAB_POSITION_KEY, readFabPosition, writeFabPosition } from './fabStorage';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('fabStorage', () => {
  it('mặc định ở mép phải, chính giữa theo chiều dọc khi chưa lưu gì (OD-MAP-19)', () => {
    expect(readFabPosition()).toEqual(DEFAULT_FAB_POSITION);
    expect(DEFAULT_FAB_POSITION).toEqual({ side: 'right', yRatio: 0.5 });
  });

  it('lưu rồi đọc lại đúng mép và tỷ lệ độ cao', () => {
    writeFabPosition({ side: 'left', yRatio: 0.3 });
    expect(JSON.parse(localStorage.getItem(FAB_POSITION_KEY) ?? '{}')).toEqual({ side: 'left', yRatio: 0.3 });
    expect(readFabPosition()).toEqual({ side: 'left', yRatio: 0.3 });
  });

  it('kẹp tỷ lệ độ cao vào [0, 1]', () => {
    expect(clampYRatio(-0.2)).toBe(0);
    expect(clampYRatio(1.7)).toBe(1);
    expect(clampYRatio(0.42)).toBe(0.42);
    expect(clampYRatio(Number.NaN)).toBe(DEFAULT_FAB_POSITION.yRatio);
    writeFabPosition({ side: 'right', yRatio: 3 });
    expect(readFabPosition().yRatio).toBe(1);
  });

  it('dữ liệu hỏng hoặc mép lạ thì về mặc định', () => {
    localStorage.setItem(FAB_POSITION_KEY, 'không phải json');
    expect(readFabPosition()).toEqual(DEFAULT_FAB_POSITION);
    localStorage.setItem(FAB_POSITION_KEY, JSON.stringify({ side: 'top', yRatio: 0.5 }));
    expect(readFabPosition()).toEqual(DEFAULT_FAB_POSITION);
  });

  it('localStorage lỗi thì đọc mặc định và ghi không ném lỗi', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(readFabPosition()).toEqual(DEFAULT_FAB_POSITION);
    expect(() => writeFabPosition({ side: 'left', yRatio: 0.2 })).not.toThrow();
  });
});
