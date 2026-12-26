// Hiệu ứng âm thanh (CHG-AUDIO-2026-12-07-02; spec-M01 FR-M01-017, BR-M01-019, SC-M01-013; spec-M02 BR-M02-028, SC-M02-021).
import { act, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSIC_DUCK_RATIO, MUSIC_FADE_MS, MUSIC_VOLUME, resetMusicPlayerForTest, setMusicActive, startBackgroundMusic } from './player';
import {
  CELEBRATE_DUCK_MS,
  playSound,
  playVisitChime,
  resetSoundEffectsForTest,
  startSoundEffects,
  visitChimeFrequency,
} from './sfx';
import { holdMusicPause, resetMusicForTest, setMusicEnabled, setMusicPageHidden, unlockMusic } from './store';

function fakeContext(state: AudioContextState = 'running') {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => ({ connect: vi.fn() });
  const ctx = {
    state,
    currentTime: 0,
    destination: {},
    oscillators: 0,
    resume: vi.fn(() => Promise.resolve()),
    createOscillator: vi.fn(() => {
      ctx.oscillators += 1;
      return { ...node(), type: 'sine', frequency: param(), start: vi.fn(), stop: vi.fn() };
    }),
    createGain: vi.fn(() => ({ ...node(), gain: param() })),
  };
  return ctx;
}

type FakeContext = ReturnType<typeof fakeContext>;
let ctx: FakeContext;
let factory: ReturnType<typeof vi.fn>;
const cleanups: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  resetMusicForTest();
  ctx = fakeContext();
  factory = vi.fn(() => ctx as unknown as AudioContext);
  resetSoundEffectsForTest(factory as unknown as () => AudioContext);
});

afterEach(() => {
  cleanups.splice(0).forEach((fn) => fn());
  resetSoundEffectsForTest();
  resetMusicPlayerForTest();
  resetMusicForTest();
  vi.useRealTimers();
});

describe('playSound', () => {
  it('chưa có tương tác đầu tiên → không tạo AudioContext, không phát', () => {
    playSound('success');
    expect(factory).not.toHaveBeenCalled();
  });

  it('sau tương tác, công tắc bật → phát cả năm hiệu ứng', () => {
    unlockMusic();
    for (const effect of ['tap', 'success', 'error', 'ready', 'celebrate'] as const) {
      const before = ctx.oscillators;
      playSound(effect);
      expect(ctx.oscillators).toBeGreaterThan(before);
    }
  });

  it('công tắc "Âm thanh" tắt → im lặng (SC-M01-013)', () => {
    unlockMusic();
    setMusicEnabled(false);
    playSound('success');
    expect(ctx.oscillators).toBe(0);
  });

  it('audio/video thuyết minh đang phát hoặc trang ẩn → im lặng; camera mở vẫn phát (SC-M02-021)', () => {
    unlockMusic();
    const media = holdMusicPause('media');
    playSound('success');
    expect(ctx.oscillators).toBe(0);
    media();

    setMusicPageHidden(true);
    playSound('success');
    expect(ctx.oscillators).toBe(0);
    setMusicPageHidden(false);

    const scanner = holdMusicPause('scanner');
    playSound('tap');
    expect(ctx.oscillators).toBeGreaterThan(0);
    scanner();
  });

  it('trình duyệt không hỗ trợ hoặc lỗi → im lặng, không ném lỗi', () => {
    resetSoundEffectsForTest(() => {
      throw new Error('no audio');
    });
    unlockMusic();
    expect(() => playSound('celebrate')).not.toThrow();
  });

  it('chạm vào trang đánh thức AudioContext đang ngủ (chỉ khi công tắc bật)', () => {
    ctx = fakeContext('suspended');
    resetSoundEffectsForTest(() => ctx as unknown as AudioContext);
    cleanups.push(startSoundEffects());
    fireEvent.click(document.body);
    expect(ctx.resume).toHaveBeenCalled();
  });
});

describe('tiếng "ting" theo tiến độ (BR-M02-028 v3.9)', () => {
  it.each([2, 5, 9, 12, 30])('hành trình %i điểm: không lượt nào thấp hơn lượt trước, lượt áp chót cao hơn lượt đầu', (n) => {
    const pitches = Array.from({ length: n - 1 }, (_, i) => visitChimeFrequency(i + 1, n));
    expect(pitches.every((hz, i) => i === 0 || hz >= pitches[i - 1]!)).toBe(true);
    if (n <= 12) expect(new Set(pitches).size).toBe(n - 1);
    else expect(pitches.at(-1)!).toBeGreaterThan(pitches[0]!);
  });

  it('đủ mọi điểm → hợp âm (nhiều nốt hơn); công tắc tắt → im', () => {
    unlockMusic();
    playVisitChime(1, 5);
    const single = ctx.oscillators;
    playVisitChime(5, 5);
    expect(ctx.oscillators - single).toBeGreaterThan(single);
    const before = ctx.oscillators;
    setMusicEnabled(false);
    playVisitChime(2, 5);
    expect(ctx.oscillators).toBe(before);
  });

  it('đang trong chuyến: nhạc im nhưng tiếng quét vẫn phát', () => {
    unlockMusic();
    const trip = holdMusicPause('trip');
    playVisitChime(1, 3);
    expect(ctx.oscillators).toBeGreaterThan(0);
    trip();
  });
});

describe('âm lượng nhạc nền', () => {
  it('0.67; âm ăn mừng làm nhạc nhỏ xuống rồi trở lại', async () => {
    const created: HTMLAudioElement[] = [];
    resetMusicPlayerForTest(() => {
      const audio = {
        loop: false,
        preload: '',
        volume: 1,
        error: null,
        play: () => Promise.resolve(),
        pause: () => undefined,
      } as unknown as HTMLAudioElement;
      created.push(audio);
      return audio;
    });
    cleanups.push(startBackgroundMusic());
    setMusicActive(true);
    fireEvent.click(document.body);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      vi.advanceTimersByTime(MUSIC_FADE_MS + 100);
    });
    const audio = created[0]!;
    expect(MUSIC_VOLUME).toBe(0.67);
    expect(audio.volume).toBeCloseTo(0.67);

    playSound('celebrate');
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(audio.volume).toBeCloseTo(MUSIC_VOLUME * MUSIC_DUCK_RATIO);

    await act(async () => {
      vi.advanceTimersByTime(CELEBRATE_DUCK_MS + MUSIC_FADE_MS + 100);
    });
    expect(audio.volume).toBeCloseTo(MUSIC_VOLUME);
  });
});
