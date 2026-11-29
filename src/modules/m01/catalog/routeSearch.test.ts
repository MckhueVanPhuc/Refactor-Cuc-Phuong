// Tìm tuyến ở danh mục (spec-M01 v3.4 FR-M01-015, BR-M01-017, SC-M01-011; CHG-SEARCH-2026-11-30-01 §6).
import { describe, expect, it } from 'vitest';
import { publicationFixture } from '../../../shared/contracts/__fixtures__/publication';
import type { PublishedRoute } from '../../../shared/contracts/publishedRoute';
import { normalizeSearchText, searchRoutes, searchWords } from './routeSearch';

function route(id: string, vi: string, en: string, stops: Array<[string, string]>): PublishedRoute {
  const base = publicationFixture().routes.A;
  return {
    ...base,
    routeId: id,
    name: { vi, en },
    checkpointSummaries: stops.map(([stopVi, stopEn], index) => ({
      checkpointId: `${id}-cp${index + 1}`,
      sequence: index + 1,
      checkpointName: { vi: stopVi, en: stopEn },
    })),
    checkpointCount: stops.length,
  };
}

const ROUTES = [
  route('r1', 'Cây Sấu cổ thụ – Đi bộ xem chim', 'Ancient Sau tree – Birdwatching walk', [
    ['Cổng vườn', 'Park gate'],
    ['Cây Sấu cổ thụ', 'Ancient Sau tree'],
  ]),
  route('r2', 'Theo dấu người xưa', 'In the footsteps of early people', [
    ['Động Người Xưa', 'Cave of Early Man'],
    ['Cây Chò ngàn năm', 'Thousand-year Cho tree'],
  ]),
  route('r3', 'Chinh phục Đỉnh Mây Bạc', 'Conquer May Bac Peak', [['Đỉnh Mây Bạc', 'May Bac Peak']]),
];

const ids = (query: string, language: 'vi' | 'en' = 'vi') => searchRoutes(ROUTES, query, language).map((hit) => hit.route.routeId);

describe('normalizeSearchText / searchWords', () => {
  it('bỏ dấu, đ → d, chữ thường, gộp khoảng trắng', () => {
    expect(normalizeSearchText('  Động   Người XƯA ')).toBe('dong nguoi xua');
    expect(normalizeSearchText('Đỉnh Mây Bạc')).toBe('dinh may bac');
    expect(searchWords('   ')).toEqual([]);
    expect(searchWords('Cây  sấu')).toEqual(['cay', 'sau']);
  });
});

describe('searchRoutes', () => {
  it('từ khóa rỗng → mọi tuyến, đúng thứ tự, không dòng điểm dừng', () => {
    expect(searchRoutes(ROUTES, '  ', 'vi')).toEqual(ROUTES.map((r) => ({ route: r, matchedStops: [] })));
  });

  it('không dấu vẫn khớp; khớp một phần của từ', () => {
    expect(ids('cay sau')).toEqual(['r1']);
    expect(ids('dong')).toEqual(['r2']);
    expect(ids('may')).toEqual(['r3']);
  });

  it('khớp nhờ tên điểm dừng → liệt kê điểm dừng khớp theo ngôn ngữ đang chọn, theo thứ tự', () => {
    const [hit] = searchRoutes(ROUTES, 'cay cho', 'vi');
    expect(hit?.route.routeId).toBe('r2');
    expect(hit?.matchedStops).toEqual(['Cây Chò ngàn năm']);
    expect(searchRoutes(ROUTES, 'cay cho', 'en')[0]?.matchedStops).toEqual(['Thousand-year Cho tree']);
  });

  it('tìm theo tên tiếng Anh khi đang ở tiếng Việt vẫn ra; dòng điểm dừng hiện tên tiếng Việt', () => {
    const hits = searchRoutes(ROUTES, 'cave', 'vi');
    expect(hits.map((h) => h.route.routeId)).toEqual(['r2']);
    expect(hits[0]?.matchedStops).toEqual(['Động Người Xưa']);
  });

  it('khớp nhờ tên tuyến và không điểm dừng nào chứa từ khóa → không có dòng điểm dừng', () => {
    const [hit] = searchRoutes(ROUTES, 'chinh phuc', 'vi');
    expect(hit?.route.routeId).toBe('r3');
    expect(hit?.matchedStops).toEqual([]);
  });

  it('nhiều từ: mọi từ phải có (ở tên tuyến hoặc tên một điểm dừng), thứ tự nào cũng được', () => {
    expect(ids('xua dong')).toEqual(['r2']);
    expect(ids('chim cong')).toEqual(['r1']);
    expect(ids('sau dong')).toEqual([]);
  });

  it('nhiều tuyến khớp → giữ thứ tự danh mục, không xếp theo độ khớp', () => {
    expect(ids('cay')).toEqual(['r1', 'r2']);
    expect(ids('c')).toEqual(['r1', 'r2', 'r3']);
  });

  it('dòng điểm dừng ưu tiên điểm chứa đủ mọi từ; không điểm nào đủ thì liệt kê điểm chứa một phần', () => {
    // Chỉ Cây Chò chứa đủ "cay cho"
    expect(searchRoutes(ROUTES, 'cay cho', 'vi')[0]?.matchedStops).toEqual(['Cây Chò ngàn năm']);
    // "xua" và "cho" nằm ở hai điểm khác nhau → liệt kê cả hai
    expect(searchRoutes(ROUTES, 'xua cho', 'vi')[0]?.matchedStops).toEqual(['Động Người Xưa', 'Cây Chò ngàn năm']);
  });

  it('không khớp → rỗng', () => {
    expect(ids('thac nuoc')).toEqual([]);
  });
});
