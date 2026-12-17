// Kho UI cục bộ của Park Map cho các lần quét không tạo lượt ghé M02 (spec-Map v1.4 US-MAP-03.2, US-MAP-03.4):
// - điểm khách quét tự do, không có chuyến (OD-MAP-18);
// - điểm ngoài tuyến quét trong chuyến đang chạy, gắn với đúng phiên đó (OD-MAP-22);
// - điểm đã ghi nhận vừa được quét lại: lần mở bản đồ kế tiếp chạy lại sóng, không bật chấm báo (OD-MAP-21);
// - điểm quét gần nhất, để phân biệt với các điểm đã quét khác kể cả khi mở lại web (OD-MAP-23).
// Lưu trong localStorage — hoàn toàn tách biệt với 3 store IndexedDB của M02 và không bao giờ đồng bộ về M03 (giữ nguyên
// BR-M02-008, BR-M02-012). localStorage lỗi thì rơi về bộ nhớ tạm trong phiên trang.
import { useSyncExternalStore } from 'react';

export const FREE_SCANS_KEY = 'cpq.map.freeScans.v1';
export const TRIP_SCANS_KEY = 'cpq.map.tripScans.v1';
export const REPLAY_KEY = 'cpq.map.replay.v1';
export const LAST_SCAN_KEY = 'cpq.map.lastScan.v1';

const EMPTY: readonly string[] = [];

/** Danh sách chuỗi không trùng trong một khóa localStorage, có thông báo khi đổi (kể cả đổi từ tab khác). */
function createIdList(key: string) {
  const listeners = new Set<() => void>();
  let fallback: readonly string[] = EMPTY;
  let cachedRaw: string | null | undefined;
  let snapshot: readonly string[] = EMPTY;

  const parse = (raw: string): readonly string[] => {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return EMPTY;
      return [...new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0))];
    } catch {
      return EMPTY;
    }
  };

  const read = (): readonly string[] => {
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      raw = null;
    }
    if (raw === null) return fallback;
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      snapshot = parse(raw);
    }
    return snapshot;
  };

  const write = (ids: readonly string[]): void => {
    fallback = ids;
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // localStorage bị khóa: giữ trong `fallback` của phiên trang.
    }
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === key) listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  };

  const reset = (): void => {
    fallback = EMPTY;
    cachedRaw = undefined;
    snapshot = EMPTY;
    try {
      localStorage.removeItem(key);
    } catch {
      // bỏ qua trong test giả lập lỗi storage
    }
    for (const listener of listeners) listener();
  };

  return { read, write, subscribe, reset };
}

const free = createIdList(FREE_SCANS_KEY);
const trip = createIdList(TRIP_SCANS_KEY);
const replay = createIdList(REPLAY_KEY);
const lastScan = createIdList(LAST_SCAN_KEY);

export const readFreeMapScans = free.read;
export const subscribeFreeMapScans = free.subscribe;

/** Ghi nhận điểm khách tự do vừa quét; trả `true` khi đây là lần đầu. */
export function recordMapFreeScan(checkpointId: string): boolean {
  const current = free.read();
  if (!checkpointId || current.includes(checkpointId)) return false;
  free.write([...current, checkpointId]);
  return true;
}

export function useFreeMapScans(): readonly string[] {
  return useSyncExternalStore(free.subscribe, free.read, () => EMPTY);
}

const tripPrefix = (sessionId: string) => `${sessionId}/`;

function tripIdsOf(entries: readonly string[], sessionId: string): string[] {
  const prefix = tripPrefix(sessionId);
  return entries.filter((entry) => entry.startsWith(prefix)).map((entry) => entry.slice(prefix.length));
}

export const readTripMapScans = (sessionId: string): string[] => tripIdsOf(trip.read(), sessionId);

/** Ghi nhận điểm ngoài tuyến quét trong phiên; chỉ giữ dữ liệu của phiên này. Trả `true` khi đây là lần đầu. */
export function recordMapTripScan(sessionId: string, checkpointId: string): boolean {
  const current = readTripMapScans(sessionId);
  if (!checkpointId || current.includes(checkpointId)) return false;
  trip.write([...current, checkpointId].map((id) => `${tripPrefix(sessionId)}${id}`));
  return true;
}

/** Điểm ngoài tuyến đã quét trong phiên đang chạy; không có phiên → rỗng. */
export function useTripMapScans(sessionId: string | undefined): readonly string[] {
  const entries = useSyncExternalStore(trip.subscribe, trip.read, () => EMPTY);
  return sessionId ? tripIdsOf(entries, sessionId) : EMPTY;
}

/** Quét lại điểm đã ghi nhận: hẹn chạy lại sóng ở lần mở bản đồ kế tiếp (không chấm báo). */
export function requestMapReplay(checkpointId: string): void {
  const current = replay.read();
  if (!current.includes(checkpointId)) replay.write([...current, checkpointId]);
}

/** Lấy và xóa các điểm đang hẹn chạy lại sóng. */
export function takeMapReplays(): readonly string[] {
  const ids = replay.read();
  if (ids.length > 0) replay.write(EMPTY);
  return ids;
}

/** Ghi nhớ điểm vừa quét; mỗi lần quét thay điểm trước đó. */
export function recordMapLastScan(checkpointId: string): void {
  if (lastScan.read()[0] !== checkpointId) lastScan.write([checkpointId]);
}

export function useMapLastScan(): string | undefined {
  return useSyncExternalStore(lastScan.subscribe, lastScan.read, () => EMPTY)[0];
}

export function resetFreeMapScansForTest(): void {
  free.reset();
  trip.reset();
  replay.reset();
  lastScan.reset();
}
