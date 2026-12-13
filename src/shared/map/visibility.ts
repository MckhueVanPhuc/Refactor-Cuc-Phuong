// Bong bóng bản đồ tự ẩn theo ngữ cảnh (spec-Map US-MAP-01.6, FR-MAP-001; specs/015-park-map tasks T016). Bộ tín hiệu
// riêng của Park Map, độc lập với Mila (plan "Độc lập với Mila"). Nhiều nguồn giữ cùng lúc được đếm tham chiếu.
import { useSyncExternalStore } from 'react';

export type MapHideSource = 'dialog' | 'scanner' | 'mascotIntro' | 'languageGate';

const holds = new Map<MapHideSource, number>();
const listeners = new Set<() => void>();

const notify = () => {
  for (const listener of listeners) listener();
};

export function isMapHidden(): boolean {
  return holds.size > 0;
}

/** Giữ trạng thái ẩn cho tới khi gọi hàm nhả; gọi hàm nhả nhiều lần chỉ tính một. */
export function holdMapHidden(source: MapHideSource): () => void {
  const wasHidden = isMapHidden();
  holds.set(source, (holds.get(source) ?? 0) + 1);
  if (!wasHidden) notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (holds.get(source) ?? 1) - 1;
    if (left > 0) holds.set(source, left);
    else holds.delete(source);
    if (!isMapHidden()) notify();
  };
}

export function subscribeMapHidden(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMapHidden(): boolean {
  return useSyncExternalStore(subscribeMapHidden, isMapHidden, isMapHidden);
}

/** Ẩn ở khu quản trị và màn quét QR riêng (`/scan`). */
export function isMapRouteAllowed(pathname: string): boolean {
  return !/^\/(?:admin|scan)(?:\/|$)/.test(pathname);
}

/** Chỉ test dùng. */
export function resetMapHiddenForTest(): void {
  holds.clear();
  listeners.clear();
}
