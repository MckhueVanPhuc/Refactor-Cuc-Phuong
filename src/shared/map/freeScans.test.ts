// OD-MAP-18: ghi nhận điểm quét tự do cục bộ cho Park Map, tách khỏi M02 và không ném lỗi khi localStorage bị khóa.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FREE_SCANS_KEY, readFreeMapScans, recordMapFreeScan, resetFreeMapScansForTest, subscribeFreeMapScans } from './freeScans';

afterEach(() => {
  vi.restoreAllMocks();
  resetFreeMapScansForTest();
});

describe('freeScans', () => {
  it('ghi nhận checkpointId không trùng lặp và phát thông báo cho subscriber', () => {
    const listener = vi.fn();
    const unsub = subscribeFreeMapScans(listener);
    expect(readFreeMapScans()).toEqual([]);

    recordMapFreeScan('cp-1');
    recordMapFreeScan('cp-1');
    recordMapFreeScan('cp-2');

    expect(readFreeMapScans()).toEqual(['cp-1', 'cp-2']);
    expect(JSON.parse(localStorage.getItem(FREE_SCANS_KEY) ?? '[]')).toEqual(['cp-1', 'cp-2']);
    expect(listener).toHaveBeenCalledTimes(2);
    unsub();
  });

  it('localStorage bị khóa thì giữ tạm trong RAM mà không ném lỗi', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(() => recordMapFreeScan('cp-mem')).not.toThrow();
    expect(readFreeMapScans()).toEqual(['cp-mem']);
  });
});
