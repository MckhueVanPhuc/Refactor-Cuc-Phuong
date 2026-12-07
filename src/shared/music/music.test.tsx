// Nhạc nền (CHG-MUSIC-2026-12-07-01; spec-M01 FR-M01-016, BR-M01-018, SC-M01-012; spec-M02 BR-M02-027, SC-M02-020).
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MusicSwitch } from './MusicSwitch';
import { MUSIC_FADE_MS, MUSIC_VOLUME, resetMusicPlayerForTest, setMusicActive, startBackgroundMusic } from './player';
import { getMusicEnabled, holdMusicPause, MUSIC_STORAGE_KEY, resetMusicForTest, setMusicEnabled } from './store';

type FakeAudio = HTMLAudioElement & { paused: boolean; playCalls: number };

function fakeAudioFactory(options: { reject?: boolean } = {}) {
  const created: FakeAudio[] = [];
  const factory = () => {
    const audio = {
      loop: false,
      preload: '',
      volume: 1,
      paused: true,
      playCalls: 0,
      error: null,
      play() {
        audio.playCalls += 1;
        if (options.reject) return Promise.reject(new Error('NotAllowedError'));
        audio.paused = false;
        return Promise.resolve();
      },
      pause() {
        audio.paused = true;
      },
    } as unknown as FakeAudio;
    created.push(audio);
    return audio;
  };
  return { factory, created };
}

let stop: () => void = () => {};

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  resetMusicForTest();
});

afterEach(() => {
  stop();
  resetMusicPlayerForTest();
  resetMusicForTest();
  vi.useRealTimers();
});

async function settle() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(MUSIC_FADE_MS + 100);
  });
}

function start(factoryOptions?: { reject?: boolean }) {
  const fake = fakeAudioFactory(factoryOptions);
  resetMusicPlayerForTest(fake.factory);
  stop = startBackgroundMusic();
  return fake;
}

describe('store nhạc nền', () => {
  it('mặc định bật; tắt thì ghi nhớ trên máy; lần tải sau vẫn tắt', () => {
    expect(getMusicEnabled()).toBe(true);
    setMusicEnabled(false);
    expect(window.localStorage.getItem(MUSIC_STORAGE_KEY)).toBe('off');
    resetMusicForTest();
    expect(getMusicEnabled()).toBe(false);
  });

  it('localStorage lỗi → vẫn bật, đổi được trong bộ nhớ', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(getMusicEnabled()).toBe(true);
    setMusicEnabled(false);
    expect(getMusicEnabled()).toBe(false);
    getItem.mockRestore();
    setItem.mockRestore();
  });
});

describe('bộ phát nhạc nền', () => {
  it('chưa tương tác thì không phát; lần chạm đầu → phát lặp, tăng dần tới 0.3', async () => {
    const fake = start();
    setMusicActive(true);
    await settle();
    expect(fake.created).toHaveLength(0);

    fireEvent.click(document.body);
    await settle();
    const audio = fake.created[0]!;
    expect(audio.loop).toBe(true);
    expect(audio.paused).toBe(false);
    expect(audio.volume).toBeCloseTo(MUSIC_VOLUME);
  });

  it('du khách đã tắt nhạc → chạm cũng không tải, không phát', async () => {
    window.localStorage.setItem(MUSIC_STORAGE_KEY, 'off');
    const fake = start();
    setMusicActive(true);
    fireEvent.click(document.body);
    await settle();
    expect(fake.created).toHaveLength(0);
  });

  it('màn quản trị → dừng; quay lại màn du khách → phát tiếp', async () => {
    const fake = start();
    setMusicActive(true);
    fireEvent.click(document.body);
    await settle();
    const audio = fake.created[0]!;
    setMusicActive(false);
    await settle();
    expect(audio.paused).toBe(true);
    setMusicActive(true);
    await settle();
    expect(audio.paused).toBe(false);
  });

  it('tạm dừng khi audio/video phát (đếm theo tệp) và khi camera mở; hết lý do thì phát tiếp', async () => {
    const fake = start();
    setMusicActive(true);
    fireEvent.click(document.body);
    await settle();
    const audio = fake.created[0]!;

    const first = holdMusicPause('media');
    const second = holdMusicPause('media');
    await settle();
    expect(audio.paused).toBe(true);
    first();
    await settle();
    expect(audio.paused).toBe(true);
    second();
    await settle();
    expect(audio.paused).toBe(false);

    const scanner = holdMusicPause('scanner');
    await settle();
    expect(audio.paused).toBe(true);
    scanner();
    scanner();
    await settle();
    expect(audio.paused).toBe(false);
  });

  it('trang ẩn → dừng; hiện lại → phát tiếp', async () => {
    const fake = start();
    setMusicActive(true);
    fireEvent.click(document.body);
    await settle();
    const audio = fake.created[0]!;
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(audio.paused).toBe(true);
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(audio.paused).toBe(false);
    visibility.mockRestore();
  });

  it('trình duyệt chặn hoặc file lỗi → im lặng, không ném lỗi; lần chạm sau thử lại', async () => {
    const fake = start({ reject: true });
    setMusicActive(true);
    fireEvent.click(document.body);
    await settle();
    expect(fake.created[0]!.playCalls).toBe(1);
    fireEvent.click(document.body);
    await settle();
    expect(fake.created[0]!.playCalls).toBe(2);
  });
});

describe('MusicSwitch', () => {
  it('role="switch", nhãn và câu phụ; bấm tắt thì nhạc dừng, bấm bật thì phát ngay', async () => {
    const fake = start();
    setMusicActive(true);
    const { getByRole } = render(<MusicSwitch language="vi" />);
    const control = getByRole('switch', { name: /Nhạc nền/ });
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(control.textContent).toContain('Phát nhạc nhẹ khi dùng ứng dụng.');

    fireEvent.click(control);
    await settle();
    expect(control.getAttribute('aria-checked')).toBe('false');
    // Lần bấm này cũng là tương tác đầu tiên: nhạc có thể vừa được gọi phát ở âm lượng 0 rồi dừng ngay, không nghe thấy
    expect(fake.created.every((audio) => audio.paused && audio.volume === 0)).toBe(true);

    fireEvent.click(control);
    await settle();
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(fake.created[0]!.paused).toBe(false);

    fireEvent.click(control);
    await settle();
    expect(fake.created[0]!.paused).toBe(true);
  });

  it('tiếng Anh', () => {
    const { getByRole } = render(<MusicSwitch language="en" />);
    expect(getByRole('switch', { name: /Background music/ }).textContent).toContain('Play soft music while using the app.');
  });
});
