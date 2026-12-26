// Âm thanh kết quả quét (spec-M02 BR-M02-028; CHG-AUDIO-2026-12-07-02).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const playSound = vi.fn();
const playVisitChime = vi.fn();
vi.mock('../../../shared/music/index', () => ({
  playSound: (effect: string) => playSound(effect),
  playVisitChime: (k: number, n: number) => playVisitChime(k, n),
}));

const { playScanSound } = await import('./scanSound');

type Kind = 'LIVE' | 'PACKAGE' | 'CLOSED' | 'INVALID' | 'CONNECTION_NEEDED';
const result = (kind: Kind, visitCreated = false) =>
  ({ display: { kind }, visitCreated }) as unknown as Parameters<typeof playScanSound>[0];

beforeEach(() => {
  playSound.mockClear();
  playVisitChime.mockClear();
});

describe('playScanSound', () => {
  it('mở được nội dung → "ting"', () => {
    playScanSound(result('LIVE'));
    playScanSound(result('PACKAGE'));
    expect(playSound.mock.calls).toEqual([['success'], ['success']]);
  });

  it('ghi được lượt ghé dù không có nội dung để mở → "ting"', () => {
    playScanSound(result('CLOSED', true));
    expect(playSound).toHaveBeenCalledWith('success');
  });

  it('lượt ghé mới có tiến độ → "ting" theo số điểm đã quét, không phát thêm tiếng khác (BR-M02-028 v3.9)', () => {
    playScanSound({ ...result('LIVE', true), progress: { k: 2, n: 5 } });
    expect(playVisitChime.mock.calls).toEqual([[2, 5]]);
    expect(playSound).not.toHaveBeenCalled();
  });

  it('mã không hợp lệ → "bụp"', () => {
    playScanSound(result('INVALID'));
    expect(playSound).toHaveBeenCalledWith('error');
  });

  it('tạm đóng hoặc cần mạng, không có lượt ghé → không có tiếng', () => {
    playScanSound(result('CLOSED'));
    playScanSound(result('CONNECTION_NEEDED'));
    expect(playSound).not.toHaveBeenCalled();
  });
});
