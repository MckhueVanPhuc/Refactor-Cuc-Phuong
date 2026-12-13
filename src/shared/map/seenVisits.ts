// Tập điểm dừng đã "xem" (đã chạy chấm báo + sóng) của phiên đang chạy (spec-Map BR-MAP-04, OD-MAP-09;
// specs/015-park-map tasks T017; research R-08). Chỉ là trạng thái giao diện cục bộ: lưu một phiên duy nhất, phiên mới
// ghi đè phiên cũ. localStorage lỗi (chế độ riêng tư) thì nhớ trong bộ nhớ của lần tải trang.
import { z } from 'zod';

export const SEEN_VISITS_KEY = 'cpq.map.seenVisits.v1';

const storedSchema = z.strictObject({ sessionId: z.string().min(1), seen: z.array(z.string()) });
type Stored = z.infer<typeof storedSchema>;

let memory: Stored | null = null;

function load(): Stored | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SEEN_VISITS_KEY);
  } catch {
    return memory;
  }
  if (raw === null) return memory;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function save(value: Stored): void {
  memory = value;
  try {
    localStorage.setItem(SEEN_VISITS_KEY, JSON.stringify(value));
  } catch {
    // Giữ trong bộ nhớ là đủ cho lần tải trang này.
  }
}

function seenOf(sessionId: string): Set<string> {
  const stored = load();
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
  memory = null;
}
