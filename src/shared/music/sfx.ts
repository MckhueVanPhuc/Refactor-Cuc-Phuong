// Hiệu ứng âm thanh (CHG-AUDIO-2026-12-07-02; spec-M01 FR-M01-017, BR-M01-019; spec-M02 BR-M02-028; design-system §4.3.1b).
// Tạo bằng Web Audio API: không có file, không cần mạng, không vào precache. Một AudioContext cho cả app, tạo/đánh thức
// trong lần tương tác của người dùng (trình duyệt chỉ cho phát sau đó). Lỗi hoặc không hỗ trợ → im lặng.
import { duckMusic } from './player';
import { getMusicEnabled, isSfxAllowed } from './store';

export type SoundEffect = 'tap' | 'success' | 'error' | 'ready' | 'celebrate';

/** Độ to chung của hiệu ứng (so với âm lượng thiết bị). */
const SFX_GAIN = 0.5;
/** Thời gian nhạc nền nhỏ xuống khi phát âm ăn mừng. */
export const CELEBRATE_DUCK_MS = 2200;

type AudioContextCtor = new () => AudioContext;
let createContext: (() => AudioContext | null) | null = null;
let context: AudioContext | null = null;

function defaultCreate(): AudioContext | null {
  const w = window as Window & { webkitAudioContext?: AudioContextCtor };
  const Ctor: AudioContextCtor | undefined = window.AudioContext ?? w.webkitAudioContext;
  return Ctor ? new Ctor() : null;
}

function getContext(): AudioContext | null {
  if (!context) {
    try {
      context = (createContext ?? defaultCreate)();
    } catch {
      context = null;
    }
  }
  return context;
}

/** Gọi trong lần tương tác của người dùng: tạo hoặc đánh thức AudioContext để các lần phát sau không bị chặn. */
export function wakeSoundEffects(): void {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
}

const WAKE_EVENTS = ['click', 'touchend', 'keydown'] as const;
let wakeStarted = false;

function onWakeInteraction(): void {
  // Chỉ tạo AudioContext khi công tắc "Âm thanh" bật; `isSfxAllowed` chưa dùng được vì lần chạm này mới mở khóa
  if (getMusicEnabled()) wakeSoundEffects();
}

/** Gắn một lần khi app khởi động: đánh thức AudioContext trong mỗi lần tương tác. Trả hàm gỡ, chỉ test dùng. */
export function startSoundEffects(): () => void {
  if (wakeStarted || typeof document === 'undefined') return () => {};
  wakeStarted = true;
  for (const type of WAKE_EVENTS) document.addEventListener(type, onWakeInteraction, { capture: true });
  return () => {
    for (const type of WAKE_EVENTS) document.removeEventListener(type, onWakeInteraction, { capture: true });
    wakeStarted = false;
  };
}

/** Một nốt có bao âm: lên nhanh, tắt dần theo hàm mũ. */
function tone(
  ctx: AudioContext,
  out: AudioNode,
  options: { at: number; freq: number; toFreq?: number; dur: number; gain: number; type?: OscillatorType; attack?: number },
): void {
  const { at, freq, toFreq, dur, gain, type = 'sine', attack = 0.005 } = options;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (toFreq) osc.frequency.exponentialRampToValueAtTime(toFreq, at + dur);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env);
  env.connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const E6 = 1318.51;
const G6 = 1567.98;

function render(ctx: AudioContext, effect: SoundEffect): void {
  const out = ctx.createGain();
  out.gain.value = SFX_GAIN;
  out.connect(ctx.destination);
  const t = ctx.currentTime + 0.01;
  switch (effect) {
    case 'tap':
      // "tách": tiếng gõ gỗ rất ngắn
      tone(ctx, out, { at: t, freq: 1800, toFreq: 900, dur: 0.06, gain: 0.35, type: 'triangle', attack: 0.002 });
      break;
    case 'success':
      // "ting": chuông hai bội âm, hai nốt nối tiếp
      tone(ctx, out, { at: t, freq: E6, dur: 0.35, gain: 0.45 });
      tone(ctx, out, { at: t, freq: E6 * 2, dur: 0.2, gain: 0.12 });
      tone(ctx, out, { at: t + 0.09, freq: G6 * 1.335, dur: 0.5, gain: 0.4 });
      tone(ctx, out, { at: t + 0.09, freq: G6 * 2.67, dur: 0.25, gain: 0.08 });
      break;
    case 'error':
      // "bụp": âm trầm, hạ cao độ, không chói
      tone(ctx, out, { at: t, freq: 260, toFreq: 130, dur: 0.2, gain: 0.6, attack: 0.008 });
      break;
    case 'ready':
      // "pop": âm nảy lên ngắn
      tone(ctx, out, { at: t, freq: 520, toFreq: 1040, dur: 0.12, gain: 0.5, attack: 0.004 });
      tone(ctx, out, { at: t + 0.08, freq: C6, dur: 0.18, gain: 0.25 });
      break;
    case 'celebrate': {
      // Ăn mừng: rải hợp âm Đô trưởng lên rồi ngân, thêm vài tiếng lấp lánh
      const notes = [C5, E5, G5, C6];
      notes.forEach((freq, i) => tone(ctx, out, { at: t + i * 0.11, freq, dur: 0.45, gain: 0.32, type: 'triangle' }));
      const chordAt = t + notes.length * 0.11;
      [C6, E6, G6].forEach((freq) => tone(ctx, out, { at: chordAt, freq, dur: 1.3, gain: 0.18, attack: 0.02 }));
      [0.15, 0.4, 0.7].forEach((delay, i) =>
        tone(ctx, out, { at: chordAt + delay, freq: [G6 * 2, E6 * 2, C6 * 4][i]!, dur: 0.25, gain: 0.07 }),
      );
      break;
    }
  }
}

/** Thang ngũ cung Đô trưởng, tính bằng nửa cung từ C5: nốt nào đứng cạnh nhau cũng êm (CHG-UX-2026-12-26-01). */
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/**
 * Cao độ (Hz) của tiếng "ting" cho lượt ghé thứ `k` trên `n` điểm, `1 ≤ k < n`. Mỗi lượt lên một bậc; hành trình dài
 * hơn thang thì chia đều nên không bao giờ thấp hơn lượt trước.
 */
export function visitChimeFrequency(k: number, n: number): number {
  const last = PENTATONIC.length - 1;
  const step = n - 2 <= last ? k - 1 : Math.floor(((k - 1) * last) / (n - 2));
  return C5 * 2 ** (PENTATONIC[Math.min(Math.max(step, 0), last)]! / 12);
}

function renderVisitChime(ctx: AudioContext, k: number, n: number): void {
  const out = ctx.createGain();
  out.gain.value = SFX_GAIN;
  out.connect(ctx.destination);
  const t = ctx.currentTime + 0.01;
  if (k >= n) {
    // Đủ mọi điểm: rải nhanh hợp âm Đô trưởng rồi để ngân, nhẹ hơn âm ăn mừng ở màn kết quả
    [C5, E5, G5, C6].forEach((freq, i) => {
      tone(ctx, out, { at: t + i * 0.07, freq, dur: 1.4, gain: 0.24 });
      tone(ctx, out, { at: t + i * 0.07, freq: freq * 2, dur: 0.6, gain: 0.05 });
    });
    return;
  }
  // "ting": nốt của lượt này rồi quãng năm phía trên, chuông hai bội âm
  const freq = visitChimeFrequency(k, n);
  tone(ctx, out, { at: t, freq, dur: 0.35, gain: 0.45 });
  tone(ctx, out, { at: t, freq: freq * 2, dur: 0.2, gain: 0.12 });
  tone(ctx, out, { at: t + 0.09, freq: freq * 1.5, dur: 0.5, gain: 0.36 });
  tone(ctx, out, { at: t + 0.09, freq: freq * 3, dur: 0.25, gain: 0.07 });
}

function play(draw: (ctx: AudioContext) => void): void {
  if (typeof window === 'undefined' || !isSfxAllowed()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    draw(ctx);
  } catch {
    // Âm thanh không bao giờ được làm hỏng màn
  }
}

/** Phát một hiệu ứng nếu được phép (BR-M01-019, BR-M02-028). Không throw. */
export function playSound(effect: SoundEffect): void {
  play((ctx) => {
    render(ctx, effect);
    if (effect === 'celebrate') duckMusic(CELEBRATE_DUCK_MS);
  });
}

/** Lượt ghé mới thứ `k` trên `n` điểm: "ting" cao dần, đủ mọi điểm thì hợp âm ngân (BR-M02-028 v3.9). Không throw. */
export function playVisitChime(k: number, n: number): void {
  play((ctx) => renderVisitChime(ctx, k, n));
}

/** Chỉ test dùng. */
export function resetSoundEffectsForTest(factory?: () => AudioContext | null): void {
  context = null;
  createContext = factory ?? null;
}
