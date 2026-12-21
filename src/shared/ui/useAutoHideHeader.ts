// Tự ẩn thanh app khi cuộn xuống và hiện lại ngay khi cuộn lên nhẹ (áp dụng trên mọi màn du khách M01/M02).
// Ở gần đầu trang (<= TOP_THRESHOLD) hoặc khi iOS overscroll âm, thanh luôn hiện để tránh nhấp nháy.
import { useEffect, useState } from 'react';

const TOP_THRESHOLD = 48;
const SCROLLED_THRESHOLD = 4;
const HIDE_DELTA = 12;
const SHOW_DELTA = 8;

export type AutoHideHeaderState = {
  /** true khi người dùng đang cuộn xuống quá ngưỡng đầu trang */
  hidden: boolean;
  /** true khi trang đã rời mép trên (dùng bật nền mờ trên màn immersive/scanner) */
  scrolled: boolean;
};

export function useAutoHideHeader(resetKey?: string): AutoHideHeaderState {
  const [state, setState] = useState<AutoHideHeaderState>({ hidden: false, scrolled: false });

  useEffect(() => {
    const initialY = Math.max(0, window.scrollY);
    setState({ hidden: false, scrolled: initialY > SCROLLED_THRESHOLD });

    let lastY = initialY;
    let anchorY = initialY;
    let direction: 'up' | 'down' | null = null;

    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const scrolled = y > SCROLLED_THRESHOLD;

      if (y <= TOP_THRESHOLD) {
        lastY = y;
        anchorY = y;
        direction = null;
        setState((prev) => (prev.hidden || prev.scrolled !== scrolled ? { hidden: false, scrolled } : prev));
        return;
      }

      if (y === lastY) return;

      const nextDirection = y > lastY ? 'down' : 'up';
      if (nextDirection !== direction) {
        direction = nextDirection;
        anchorY = lastY;
      }
      lastY = y;

      if (direction === 'down' && y - anchorY >= HIDE_DELTA) {
        anchorY = y;
        setState((prev) => (prev.hidden && prev.scrolled === scrolled ? prev : { hidden: true, scrolled }));
      } else if (direction === 'up' && anchorY - y >= SHOW_DELTA) {
        anchorY = y;
        setState((prev) => (!prev.hidden && prev.scrolled === scrolled ? prev : { hidden: false, scrolled }));
      } else {
        setState((prev) => (prev.scrolled === scrolled ? prev : { ...prev, scrolled }));
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [resetKey]);

  return state;
}
