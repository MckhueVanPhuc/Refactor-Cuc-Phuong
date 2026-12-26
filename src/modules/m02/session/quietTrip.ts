// Im lặng trong chuyến đi (spec-M02 BR-M02-027 v3.9; CHG-UX-2026-12-26-01): còn phiên `DANG_DIEN_RA` thì giữ nhạc nền
// tạm dừng ở mọi màn, kể cả khi mở Danh mục hay Cài đặt giữa chuyến; tab khác bắt đầu/kết thúc chuyến cũng thấy ngay.
// Chỉ đọc phiên, không ghi gì. Đăng ký một lần từ src/app/App.tsx.
import { liveQuery } from 'dexie';
import { holdMusicPause } from '../../../shared/music/index';
import { hasRunningSession } from '../storage/readers';

let stop: (() => void) | null = null;

export function startQuietTrip(): () => void {
  if (stop) return stop;
  let release: (() => void) | null = null;
  const subscription = liveQuery(hasRunningSession).subscribe({
    next: (running) => {
      if (running) {
        release ??= holdMusicPause('trip');
        return;
      }
      release?.();
      release = null;
    },
    // Không đọc được IndexedDB: màn thực địa vẫn im theo đường dẫn (src/app/musicScope.ts)
    error: () => undefined,
  });
  stop = () => {
    subscription.unsubscribe();
    release?.();
    stop = null;
  };
  return stop;
}
