// Công tắc "Âm thanh" ở màn Cài đặt (CHG-MUSIC-2026-12-07-01; đổi tên từ "Nhạc nền" CHG-AUDIO-2026-12-07-02; spec-M01
// FR-M01-016, FR-M01-017; design-system §9.5): hàng thứ hai, cùng hình với công tắc "Hiệu ứng chuyển động"; điều khiển cả
// nhạc nền và hiệu ứng âm thanh. Bật bằng một lần chạm nên nhạc phát ngay; lựa chọn được ghi nhớ trên máy.
import { useSyncExternalStore } from 'react';
import switchStyles from '../motion/MotionSwitch.module.css';
import { getMusicEnabled, setMusicEnabled, subscribeMusic } from './store';

const LABELS = {
  vi: { label: 'Âm thanh', hint: 'Nhạc nền và tiếng phản hồi khi thao tác.' },
  en: { label: 'Sound', hint: 'Background music and feedback sounds.' },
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
