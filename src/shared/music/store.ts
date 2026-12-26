// Trạng thái nhạc nền (CHG-MUSIC-2026-12-07-01; spec-M01 FR-M01-016, BR-M01-018; spec-M02 BR-M02-027).
// - Bật/tắt: mặc định bật; ghi nhớ trên máy bằng localStorage (không phải entity, không gửi đi đâu). Đọc/ghi lỗi → bật,
//   chỉ giữ trong bộ nhớ.
// - Mở khóa: trình duyệt chỉ cho phát sau tương tác đầu tiên của người dùng trên trang.
// - Tạm dừng: đếm theo lý do (nhiều tệp audio/video cùng phát, camera quét, đang trong chuyến) và trang ẩn.
// Mọi thay đổi báo cho listener ngay, đồng bộ, để bộ phát gọi `play()` trong chính lần chạm (iOS đòi điều này).

export const MUSIC_STORAGE_KEY = 'cpq.music';

/** `trip`: đang có chuyến chạy (spec-M02 BR-M02-027 v3.9). */
export type MusicPauseReason = 'media' | 'scanner' | 'trip';

let enabled: boolean | null = null;
let unlocked = false;
let hidden = false;
const holds = new Map<MusicPauseReason, number>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of [...listeners]) listener();
}

function readEnabled(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function getMusicEnabled(): boolean {
  if (enabled === null) enabled = readEnabled();
  return enabled;
}

export function setMusicEnabled(on: boolean): void {
  if (getMusicEnabled() === on) return;
  enabled = on;
  try {
    window.localStorage.setItem(MUSIC_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Không lưu được (chế độ riêng tư, bị chặn): vẫn đổi trong lần tải trang này
  }
  notify();
}

/** Người dùng vừa tương tác với trang: từ giờ được phép phát. */
export function unlockMusic(): void {
  if (unlocked) return;
  unlocked = true;
  notify();
}

export function setMusicPageHidden(value: boolean): void {
  if (hidden === value) return;
  hidden = value;
  notify();
}

/** Giữ nhạc tạm dừng vì `reason` đến khi gọi hàm trả về. Gọi hàm trả về nhiều lần chỉ tính một. */
export function holdMusicPause(reason: MusicPauseReason): () => void {
  holds.set(reason, (holds.get(reason) ?? 0) + 1);
  if (holds.size === 1 && holds.get(reason) === 1) notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (holds.get(reason) ?? 1) - 1;
    if (left > 0) {
      holds.set(reason, left);
      return;
    }
    holds.delete(reason);
    if (holds.size === 0) notify();
  };
}

/** Nhạc được phép phát (chưa tính màn hiện tại có phải màn du khách không). */
export function isMusicAllowed(): boolean {
  return getMusicEnabled() && unlocked && !hidden && holds.size === 0;
}

/**
 * Hiệu ứng âm thanh được phép phát (CHG-AUDIO-2026-12-07-02; BR-M01-019, BR-M02-028): cùng công tắc "Âm thanh", sau tương
 * tác đầu tiên, trang hiện, không có audio/video thuyết minh đang phát. Camera quét mở vẫn được phát (tiếng mở camera).
 */
export function isSfxAllowed(): boolean {
  return getMusicEnabled() && unlocked && !hidden && !holds.has('media');
}

export function subscribeMusic(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Chỉ test dùng. */
export function resetMusicForTest(): void {
  enabled = null;
  unlocked = false;
  hidden = false;
  holds.clear();
  listeners.clear();
}
