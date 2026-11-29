// Tìm tuyến ở danh mục theo tên tuyến hoặc tên điểm dừng (spec-M01 v3.4 FR-M01-015, BR-M01-017;
// CHG-SEARCH-2026-11-30-01). Chạy trên máy với các tuyến đang hiện; không chấm điểm, không đổi thứ tự.
import { useSyncExternalStore } from 'react';
import type { LanguageCode } from '../../../shared/contracts/languagePreference';
import type { PublishedRoute } from '../../../shared/contracts/publishedRoute';

/** Chữ thường, bỏ dấu tiếng Việt (`đ` → `d`), gộp khoảng trắng. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Các từ của từ khóa sau khi chuẩn hóa; rỗng nghĩa là không tìm. */
export function searchWords(query: string): string[] {
  const normalized = normalizeSearchText(query);
  return normalized === '' ? [] : normalized.split(' ');
}

export type SearchHit = {
  route: PublishedRoute;
  /**
   * Tên (ngôn ngữ đang chọn, theo thứ tự điểm dừng) các điểm dừng chứa mọi từ của từ khóa; không điểm nào chứa đủ thì
   * các điểm chứa ít nhất một từ
   */
  matchedStops: string[];
};

/**
 * Giữ, theo thứ tự đầu vào, các tuyến mà mỗi từ của từ khóa đều có trong tên tuyến hoặc trong tên ít nhất một điểm dừng
 * của tuyến (các từ có thể nằm ở những tên khác nhau), xét cả `vi` lẫn `en`. Không có từ nào: trả mọi tuyến.
 */
export function searchRoutes(routes: readonly PublishedRoute[], query: string, language: LanguageCode): SearchHit[] {
  const words = searchWords(query);
  if (words.length === 0) return routes.map((route) => ({ route, matchedStops: [] }));
  const hits: SearchHit[] = [];
  for (const route of routes) {
    const routeName = normalizeSearchText(`${route.name.vi} ${route.name.en}`);
    const stops = route.checkpointSummaries.map((stop) => ({
      label: stop.checkpointName[language],
      text: normalizeSearchText(`${stop.checkpointName.vi} ${stop.checkpointName.en}`),
    }));
    const everyWordFound = words.every((word) => routeName.includes(word) || stops.some((stop) => stop.text.includes(word)));
    if (!everyWordFound) continue;
    const full = stops.filter((stop) => words.every((word) => stop.text.includes(word)));
    const partial = full.length > 0 ? full : stops.filter((stop) => words.some((word) => stop.text.includes(word)));
    hits.push({ route, matchedStops: partial.map((stop) => stop.label) });
  }
  return hits;
}

// Từ khóa là state tạm trong bộ nhớ (D6): còn khi mở chi tiết rồi quay lại, mất khi tải lại trang; không lên URL, không lưu.
let currentQuery = '';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setCatalogQuery(query: string): void {
  if (query === currentQuery) return;
  currentQuery = query;
  for (const listener of listeners) listener();
}

export function useCatalogQuery(): string {
  return useSyncExternalStore(subscribe, () => currentQuery, () => currentQuery);
}
