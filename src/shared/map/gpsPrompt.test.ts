// Cờ 1 lần của hộp thoại Mila hỏi vị trí & nhận diện nền tảng thiết bị (spec-Map OD-MAP-26, OD-MAP-27).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectGpsPlatform, GPS_PROMPT_STORAGE_KEY, hasSeenGpsPrompt, markGpsPromptSeen, resetGpsPromptForTest } from './gpsPrompt';

afterEach(() => {
  resetGpsPromptForTest();
  vi.restoreAllMocks();
});

describe('gpsPrompt storage', () => {
  it('mặc định chưa hỏi; sau khi đánh dấu thì nhớ trong localStorage', () => {
    expect(hasSeenGpsPrompt()).toBe(false);
    markGpsPromptSeen();
    expect(hasSeenGpsPrompt()).toBe(true);
    expect(localStorage.getItem(GPS_PROMPT_STORAGE_KEY)).toBe('1');
  });

  it('vẫn hoạt động trong bộ nhớ khi localStorage bị khóa', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(hasSeenGpsPrompt()).toBe(false);
    markGpsPromptSeen();
    expect(hasSeenGpsPrompt()).toBe(true);
  });
});

describe('detectGpsPlatform', () => {
  it('nhận diện iPhone Safari', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
    expect(detectGpsPlatform(ua)).toBe('ios-safari');
  });

  it('nhận diện Zalo, Facebook và WKWebView iOS là trình duyệt trong ứng dụng (in-app)', () => {
    expect(detectGpsPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo/24.10')).toBe('in-app');
    expect(detectGpsPlatform('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 [FBAN/FBIOS;FBAV/450.0]')).toBe('in-app');
    expect(detectGpsPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148')).toBe('in-app');
  });

  it('nhận diện Android Chrome và trình duyệt khác', () => {
    expect(detectGpsPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36')).toBe('android');
    expect(detectGpsPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36')).toBe('other');
  });
});
