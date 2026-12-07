// Âm thanh kết quả quét (spec-M02 BR-M02-028; CHG-AUDIO-2026-12-07-02).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const playSound = vi.fn();
vi.mock('../../../shared/music/index', () => ({ playSound: (effect: string) => playSound(effect) }));

const { playScanSound } = await import('./scanSound');

type Kind = 'LIVE' | 'PACKAGE' | 'CLOSED' | 'INVALID' | 'CONNECTION_NEEDED';
const result = (kind: Kind, visitCreated = false) =>
  ({ display: { kind }, visitCreated }) as unknown as Parameters<typeof playScanSound>[0];

beforeEach(() => playSound.mockClear());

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
