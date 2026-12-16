// Kho UI cục bộ riêng của Park Map cho các điểm dừng khách quét tự do không theo tuyến (spec-Map v1.3 US-MAP-03.2,
// OD-MAP-18). Lưu trong localStorage — hoàn toàn tách biệt với 3 store IndexedDB của M02 và không bao giờ đồng bộ về
// M03 (giữ nguyên BR-M02-012 / freeVisitor.zeroRecords). localStorage lỗi thì rơi về bộ nhớ tạm trong phiên trang.
import { useSyncExternalStore } from 'react';

export const FREE_SCANS_KEY = 'cpq.map.freeScans.v1';

const listeners = new Set<() => void>();
let fallbackIds: string[] = [];
let cachedRaw: string | null | undefined;
let cachedSnapshot: readonly string[] = [];

function notify(): void {
  cachedRaw = undefined;
  for (const listener of listeners) listener();
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(FREE_SCANS_KEY);
  } catch {
    return null;
  }
}

export function readFreeMapScans(): readonly string[] {
  const raw = readRaw();
  if (raw === null) {
    if (fallbackIds.length > 0) return fallbackIds;
    return cachedSnapshot.length === 0 ? cachedSnapshot : (cachedSnapshot = []);
  }
  if (raw === cachedRaw) return cachedSnapshot;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedRaw = raw;
      cachedSnapshot = [];
      return cachedSnapshot;
    }
    const ids = [...new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0))];
    cachedRaw = raw;
    cachedSnapshot = ids;
    return cachedSnapshot;
  } catch {
    cachedRaw = raw;
    cachedSnapshot = [];
    return cachedSnapshot;
  }
}

/** Ghi nhận một checkpointId mà khách tự do vừa quét QR hợp lệ để bật hiệu ứng trên Park Map. */
export function recordMapFreeScan(checkpointId: string): void {
  if (!checkpointId) return;
  const current = readFreeMapScans();
  if (current.includes(checkpointId)) return;
  const next = [...current, checkpointId];
  fallbackIds = next;
  try {
    localStorage.setItem(FREE_SCANS_KEY, JSON.stringify(next));
  } catch {
    // localStorage bị khóa: giữ trong fallbackIds của phiên trang.
  }
  notify();
}

export function subscribeFreeMapScans(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FREE_SCANS_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export function useFreeMapScans(): readonly string[] {
  return useSyncExternalStore(subscribeFreeMapScans, readFreeMapScans, () => []);
}

export function resetFreeMapScansForTest(): void {
  fallbackIds = [];
  cachedRaw = undefined;
  cachedSnapshot = [];
  try {
    localStorage.removeItem(FREE_SCANS_KEY);
  } catch {
    // bỏ qua trong test giả lập lỗi storage
  }
  notify();
}
