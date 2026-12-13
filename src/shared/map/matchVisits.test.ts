// BR-MAP-03 / OD-MAP-10: khớp lượt ghé M02 với danh sách tĩnh theo `checkpointId` (specs/015-park-map tasks T010).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ParkCheckpoint } from './checkpoints';
import { matchVisitedPointIds, resetUnknownWarningsForTest, warnUnknownCheckpoints } from './matchVisits';

const points: ParkCheckpoint[] = [
  { checkpointId: 'A', name: { vi: 'Động Người Xưa', en: 'Prehistoric Man Cave' }, position: { lat: 20.29, lng: 105.67 } },
  { checkpointId: 'B', name: { vi: 'Cây Chò ngàn năm', en: 'Thousand-Year-Old Cho Tree' }, position: { lat: 20.36, lng: 105.6 } },
  { checkpointId: 'C', name: { vi: 'Vách đá hóa thạch', en: 'Fossil Cliff' }, position: null },
];

afterEach(() => {
  vi.restoreAllMocks();
  resetUnknownWarningsForTest();
});

describe('matchVisitedPointIds', () => {
  it('khớp chính xác theo checkpointId, giữ thứ tự danh sách tĩnh và bỏ trùng', () => {
    expect(matchVisitedPointIds(['B', 'A', 'B'], points)).toEqual({ visited: ['A', 'B'], unknown: [] });
  });

  it('không phụ thuộc tên: đổi tên ở M03 vẫn khớp vì mã không đổi', () => {
    const renamed = points.map((p) => ({ ...p, name: { vi: `${p.name.vi} (mới)`, en: p.name.en } }));
    expect(matchVisitedPointIds(['A'], renamed).visited).toEqual(['A']);
  });

  it('không khớp theo tên hay theo chữ hoa/thường của mã', () => {
    expect(matchVisitedPointIds(['Động Người Xưa', 'a'], points)).toEqual({ visited: [], unknown: ['Động Người Xưa', 'a'] });
  });

  it('điểm chưa có tọa độ vẫn được nhận là đã ghé, không tính là mã lạ', () => {
    expect(matchVisitedPointIds(['C'], points)).toEqual({ visited: ['C'], unknown: [] });
  });

  it('không có lượt ghé thì không điểm nào sáng', () => {
    expect(matchVisitedPointIds([], points)).toEqual({ visited: [], unknown: [] });
  });
});

describe('warnUnknownCheckpoints', () => {
  it('bản build thử cảnh báo mỗi mã lạ một lần', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warnUnknownCheckpoints(['X'], false);
    warnUnknownCheckpoints(['X', 'Y'], false);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[0]?.[0])).toContain('X');
    expect(String(warn.mock.calls[1]?.[0])).toContain('Y');
  });

  it('bản Production không cảnh báo', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warnUnknownCheckpoints(['X'], true);
    expect(warn).not.toHaveBeenCalled();
  });
});
