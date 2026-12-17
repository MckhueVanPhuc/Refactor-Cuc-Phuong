// Tập điểm dừng đã "xem" (đã chạy chấm báo + sóng) của phiên đang chạy (spec-Map BR-MAP-04, OD-MAP-09;
// specs/015-park-map tasks T017; research R-08). Chỉ là trạng thái giao diện cục bộ: lưu một phiên duy nhất, phiên mới
// ghi đè phiên cũ. Điểm khách quét tự do có tập riêng để bắt đầu một chuyến không làm quên điểm đã xem (OD-MAP-18). localStorage lỗi (chế độ riêng tư) thì nhớ trong bộ nhớ của lần tải trang.
import { z } from 'zod';

export const SEEN_VISITS_KEY = 'cpq.map.seenVisits.v1';
export const SEEN_FREE_KEY = 'cpq.map.seenFree.v1';
/** Phạm vi của điểm quét tự do, dùng thay `sessionId`. */
export const FREE_SCAN_SCOPE = 'free';

const keyOf = (scopeId: string) => (scopeId === FREE_SCAN_SCOPE ? SEEN_FREE_KEY : SEEN_VISITS_KEY);

const storedSchema = z.strictObject({ sessionId: z.string().min(1), seen: z.array(z.string()) });
type Stored = z.infer<typeof storedSchema>;

const memory = new Map<string, Stored>();

function load(key: string): Stored | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
  if (raw === null) return memory.get(key) ?? null;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function save(value: Stored): void {
  const key = keyOf(value.sessionId);
  memory.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Giữ trong bộ nhớ là đủ cho lần tải trang này.
  }
}

function seenOf(sessionId: string): Set<string> {
  const stored = load(keyOf(sessionId));
  return new Set(stored && stored.sessionId === sessionId ? stored.seen : []);
}

/** Điểm đã có lượt ghé nhưng chưa chạy chấm báo/sóng trong phiên này. */
export function unseenPointIds(sessionId: string, visitedIds: readonly string[]): string[] {
  const seen = seenOf(sessionId);
  return [...new Set(visitedIds)].filter((id) => !seen.has(id));
}

/** Đánh dấu đã xem khi bản đồ mở; phiên khác với phiên đang lưu thì bỏ tập cũ. */
export function markPointsSeen(sessionId: string, ids: readonly string[]): void {
  const seen = seenOf(sessionId);
  for (const id of ids) seen.add(id);
  save({ sessionId, seen: [...seen] });
}

/** Chỉ test dùng. */
export function resetSeenVisitsForTest(): void {
  memory.clear();
}
