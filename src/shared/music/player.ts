// Bộ phát nhạc nền (CHG-MUSIC-2026-12-07-01; spec-M01 BR-M01-018). Một phần tử <audio> cho cả app, chỉ tạo khi lần đầu
// cần phát (du khách đã tắt nhạc thì không tải file). Phát lặp, âm lượng 0.3, tăng/giảm dần khoảng 1 giây. Lỗi tải hoặc
// trình duyệt chặn → im lặng, không báo lỗi; lần tương tác sau thử lại. File không nằm trong precache (vite.config.ts).
import musicUrl from '../../../assets/audio/background-music.mp3';
import { isMusicAllowed, setMusicPageHidden, subscribeMusic, unlockMusic } from './store';

export const MUSIC_VOLUME = 0.3;
export const MUSIC_FADE_MS = 1000;
const FADE_STEP_MS = 50;

/** Sự kiện được trình duyệt tính là kích hoạt của người dùng (cho phép phát âm thanh). */
const INTERACTION_EVENTS = ['click', 'touchend', 'keydown'] as const;

type CreateAudio = () => HTMLAudioElement;
let createAudio: CreateAudio = () => new Audio(musicUrl);

let audio: HTMLAudioElement | null = null;
let fadeTimer: ReturnType<typeof setInterval> | undefined;
let playing = false;
let active = false;
let started = false;

function ensureAudio(): HTMLAudioElement {
  if (!audio) {
    const element = createAudio();
    element.loop = true;
    element.preload = 'auto';
    element.volume = 0;
    audio = element;
  }
  return audio;
}

function stopFade(): void {
  if (fadeTimer !== undefined) clearInterval(fadeTimer);
  fadeTimer = undefined;
}

function fadeTo(element: HTMLAudioElement, target: number, done?: () => void): void {
  stopFade();
  const step = (MUSIC_VOLUME * FADE_STEP_MS) / MUSIC_FADE_MS;
  fadeTimer = setInterval(() => {
    const current = element.volume;
    const next = target > current ? Math.min(target, current + step) : Math.max(target, current - step);
    element.volume = next;
    // iOS không cho đổi âm lượng bằng code (volume luôn 1): dừng tăng/giảm ngay thay vì lặp mãi
    if (element.volume === target || element.volume === current) {
      stopFade();
      done?.();
    }
  }, FADE_STEP_MS);
}

function sync(): void {
  const should = active && isMusicAllowed();
  if (should === playing) return;
  playing = should;
  if (should) {
    const element = ensureAudio();
    let attempt: Promise<void> | undefined;
    try {
      attempt = element.play();
    } catch {
      attempt = Promise.reject(new Error('play'));
    }
    Promise.resolve(attempt).then(
      () => {
        if (playing && audio === element) fadeTo(element, MUSIC_VOLUME);
        else element.pause();
      },
      () => {
        // Bị chặn hoặc không tải được: im lặng; tương tác sau thử lại. File lỗi → tạo phần tử mới để tải lại
        if (audio === element) {
          playing = false;
          if (element.error) audio = null;
        }
      },
    );
  } else if (audio) {
    const element = audio;
    fadeTo(element, 0, () => {
      if (!playing) element.pause();
    });
  }
}

function onInteraction(): void {
  unlockMusic();
  // Thử lại sau khi lần trước bị chặn (store không đổi nên không tự báo)
  sync();
}

function onVisibility(): void {
  setMusicPageHidden(document.visibilityState === 'hidden');
}

/** Gắn bộ phát vào trang một lần (App gọi khi khởi động). Trả hàm gỡ, chỉ test dùng. */
export function startBackgroundMusic(): () => void {
  if (started || typeof document === 'undefined') return () => {};
  started = true;
  const unsubscribe = subscribeMusic(sync);
  for (const type of INTERACTION_EVENTS) document.addEventListener(type, onInteraction, { capture: true });
  document.addEventListener('visibilitychange', onVisibility);
  onVisibility();
  return () => {
    unsubscribe();
    for (const type of INTERACTION_EVENTS) document.removeEventListener(type, onInteraction, { capture: true });
    document.removeEventListener('visibilitychange', onVisibility);
    started = false;
  };
}

/** Màn hiện tại có phải màn du khách (M01/M02) không; màn quản trị → dừng nhạc. */
export function setMusicActive(value: boolean): void {
  if (active === value) return;
  active = value;
  sync();
}

/** Chỉ test dùng. */
export function resetMusicPlayerForTest(factory?: CreateAudio): void {
  stopFade();
  audio?.pause();
  audio = null;
  playing = false;
  active = false;
  started = false;
  createAudio = factory ?? (() => new Audio(musicUrl));
}
