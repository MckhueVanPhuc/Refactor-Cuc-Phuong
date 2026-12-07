// Công tắc "Nhạc nền" ở màn Cài đặt (CHG-MUSIC-2026-12-07-01; spec-M01 FR-M01-016; design-system §9.5): hàng thứ hai,
// cùng hình với công tắc "Hiệu ứng chuyển động". Bật bằng một lần chạm nên nhạc phát ngay; lựa chọn được ghi nhớ trên máy.
import { useSyncExternalStore } from 'react';
import switchStyles from '../motion/MotionSwitch.module.css';
import { getMusicEnabled, setMusicEnabled, subscribeMusic } from './store';

const LABELS = {
  vi: { label: 'Nhạc nền', hint: 'Phát nhạc nhẹ khi dùng ứng dụng.' },
  en: { label: 'Background music', hint: 'Play soft music while using the app.' },
} as const;

export function useMusicEnabled(): boolean {
  return useSyncExternalStore(subscribeMusic, getMusicEnabled, getMusicEnabled);
}

export function MusicSwitch({ language }: { language: 'vi' | 'en' }) {
  const on = useMusicEnabled();
  const labels = LABELS[language];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={switchStyles.row}
      data-music-switch=""
      onClick={() => setMusicEnabled(!on)}
    >
      <span className={switchStyles.text}>
        <span className={switchStyles.label}>{labels.label}</span>
        <span className={switchStyles.hint}>{labels.hint}</span>
      </span>
      <span className={switchStyles.track} aria-hidden="true">
        <span className={switchStyles.thumb} />
      </span>
    </button>
  );
}
