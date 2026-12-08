// Tự co cỡ chữ tiêu đề tuyến để nằm gọn trên 1 dòng cho cả tiếng Việt và tiếng Anh.
// Chỉ đặt biến CSS không đơn vị `--fit-scale` (0 < scale <= 1); cỡ tối đa và cỡ sàn lấy từ token trong CSS qua
// `font-size: max(var(--fit-min-size), calc(var(--fit-max-size) * var(--fit-scale, 1)))`.
// Nếu đã chạm cỡ sàn mà chữ vẫn vượt khung (ví dụ tên dài gần 100 ký tự trên màn rất hẹp), bật `data-fit-wrap="true"` để không tràn ngang.
import { useLayoutEffect, type RefObject } from 'react';

const MIN_SCALE_FLOOR = 0.35;
const BINARY_SEARCH_STEPS = 8;

export function fitElementToSingleLine(el: HTMLElement): void {
  delete el.dataset['fitWrap'];
  el.style.setProperty('--fit-scale', '1');

  const available = el.clientWidth;
  if (available <= 0) {
    el.style.removeProperty('--fit-scale');
    return;
  }

  if (el.scrollWidth <= available) {
    return;
  }

  let low = MIN_SCALE_FLOOR;
  let high = 1;
  for (let step = 0; step < BINARY_SEARCH_STEPS; step += 1) {
    const mid = (low + high) / 2;
    el.style.setProperty('--fit-scale', mid.toFixed(4));
    if (el.scrollWidth <= el.clientWidth) {
      low = mid;
    } else {
      high = mid;
    }
  }

  el.style.setProperty('--fit-scale', low.toFixed(4));
  if (el.scrollWidth > el.clientWidth + 1) {
    el.dataset['fitWrap'] = 'true';
  }
}

export function useFitSingleLine(ref: RefObject<HTMLElement | null>, text: string): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    fitElementToSingleLine(el);

    let lastWidth = el.clientWidth;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const current = ref.current;
            if (!current) return;
            const width = current.clientWidth;
            if (width === lastWidth) return;
            lastWidth = width;
            fitElementToSingleLine(current);
          })
        : undefined;

    const observeTarget = el.parentElement ?? el;
    observer?.observe(observeTarget);

    let alive = true;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (alive && ref.current) {
          lastWidth = ref.current.clientWidth;
          fitElementToSingleLine(ref.current);
        }
      });
    }

    return () => {
      alive = false;
      observer?.disconnect();
    };
  }, [ref, text]);
}
