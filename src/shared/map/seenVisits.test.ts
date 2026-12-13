// BR-MAP-04 / OD-MAP-09: chấm báo và sóng chỉ 1 lần cho mỗi điểm dừng trong một phiên (specs/015-park-map tasks T013).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { markPointsSeen, resetSeenVisitsForTest, SEEN_VISITS_KEY, unseenPointIds } from './seenVisits';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  resetSeenVisitsForTest();
});

describe('seenVisits', () => {
  it('điểm mới chưa xem đúng một lần: sau khi đánh dấu đã xem thì không còn', () => {
    expect(unseenPointIds('S1', ['A'])).toEqual(['A']);
    markPointsSeen('S1', ['A']);
    expect(unseenPointIds('S1', ['A'])).toEqual([]);
  });

  it('nhiều điểm mới trước khi mở bản đồ: cùng chưa xem, đánh dấu một lượt', () => {
    expect(unseenPointIds('S1', ['A', 'B'])).toEqual(['A', 'B']);
    markPointsSeen('S1', ['A', 'B']);
    expect(unseenPointIds('S1', ['A', 'B', 'C'])).toEqual(['C']);
  });

  it('lưu theo sessionId trong localStorage', () => {
    markPointsSeen('S1', ['A']);
    expect(JSON.parse(localStorage.getItem(SEEN_VISITS_KEY) ?? '{}')).toEqual({ sessionId: 'S1', seen: ['A'] });
  });

  it('phiên mới bắt đầu từ rỗng và dọn tập của phiên cũ', () => {
    markPointsSeen('S1', ['A']);
    expect(unseenPointIds('S2', ['A'])).toEqual(['A']);
    markPointsSeen('S2', ['B']);
    expect(JSON.parse(localStorage.getItem(SEEN_VISITS_KEY) ?? '{}')).toEqual({ sessionId: 'S2', seen: ['B'] });
    expect(unseenPointIds('S1', ['A'])).toEqual(['A']);
  });

  it('dữ liệu hỏng trong storage coi như rỗng', () => {
    localStorage.setItem(SEEN_VISITS_KEY, '{không phải json');
    expect(unseenPointIds('S1', ['A'])).toEqual(['A']);
    localStorage.setItem(SEEN_VISITS_KEY, JSON.stringify({ sessionId: 'S1', seen: 'A' }));
    expect(unseenPointIds('S1', ['A'])).toEqual(['A']);
  });

  it('localStorage lỗi (chế độ riêng tư): vẫn nhớ trong bộ nhớ của lần tải trang', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(unseenPointIds('S1', ['A'])).toEqual(['A']);
    markPointsSeen('S1', ['A']);
    expect(unseenPointIds('S1', ['A'])).toEqual([]);
  });
});
