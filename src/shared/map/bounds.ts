// Khung VQG Cúc Phương cho `maxBounds`, nút Toàn cảnh và kiểm tra GPS ngoài Vườn (spec-Map US-MAP-02.3, US-MAP-04.4;
// specs/015-park-map tasks T015). Trùng khung cắt `assets/map/cuc-phuong.pmtiles` (research, nhật ký T003): ngoài khung
// không có dữ liệu bản đồ nền.

export type LatLng = { lat: number; lng: number };

/** Khung kiểm tra GPS trong/ngoài VQG Cúc Phương (US-MAP-04.4): `[[tây, nam], [đông, bắc]]`. */
export const PARK_BOUNDS: [[number, number], [number, number]] = [
  [105.47, 20.18],
  [105.8, 20.42],
];

/**
 * Ranh giới ô tile thực tế có dữ liệu trong `assets/map/cuc-phuong.pmtiles` (zoom 9–10: x=406/812, y=226/452..453).
 * Kẹp `maxBounds` trong khung này để màn hình điện thoại không bao giờ lộ khoảng trắng ngoài rìa tile (OD-MAP-13).
 */
export const TILE_COVERAGE_BOUNDS: [[number, number], [number, number]] = [
  [105.46875, 19.97335],
  [105.8203125, 20.63278],
];

/** Khung nhìn Toàn cảnh gọn quanh ranh giới VQG và 15 điểm dừng (tránh đẩy mép tây tràn khỏi `TILE_COVERAGE_BOUNDS`). */
export const PARK_VIEW_BOUNDS: [[number, number], [number, number]] = [
  [105.48, 20.22],
  [105.755, 20.405],
];

/** `[kinh độ, vĩ độ]` tâm khung. */
export const PARK_CENTER: [number, number] = [105.635, 20.3];
export const PARK_DEFAULT_ZOOM = 11;
/** PMTiles có dữ liệu zoom 9–15 (toàn cảnh trên điện thoại dọc cần ~9,7); giới hạn 16,5 tránh overzoom quá trống (OD-MAP-13). */
export const PARK_MIN_ZOOM = 9;
export const PARK_MAX_ZOOM = 16.5;

export function isInsideParkBounds({ lat, lng }: LatLng): boolean {
  const [[west, south], [east, north]] = PARK_BOUNDS;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

// Tọa độ Mercator chuẩn hóa [0, 1] (y hướng xuống) như MapLibre
const mercatorX = (lng: number) => (lng + 180) / 360;
const mercatorY = (lat: number) => {
  const rad = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
};
const lngOf = (x: number) => x * 360 - 180;
const latOf = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
/** Nới thêm chút để làm tròn số không chặn đúng khung Toàn cảnh. */
const SLACK = 1.02;

/**
 * Khung giới hạn kéo (`maxBounds`) cho một khung nhìn `width × height` (điểm ảnh CSS): luôn nằm gọn trong
 * `TILE_COVERAGE_BOUNDS` để không lộ khoảng trắng ngoài rìa dữ liệu PMTiles trên điện thoại dọc (OD-MAP-13),
 * đồng thời đủ rộng theo chiều dọc để thu nhỏ được tới Toàn cảnh của Vườn (`PARK_VIEW_BOUNDS`).
 */
export function overviewMaxBounds(width: number, height: number, padding: number): [[number, number], [number, number]] {
  const [[tileW, tileS], [tileE, tileN]] = TILE_COVERAGE_BOUNDS;
  const [[west, south], [east, north]] = PARK_VIEW_BOUNDS;
  const x0 = mercatorX(west);
  const x1 = mercatorX(east);
  const y0 = mercatorY(north);
  const y1 = mercatorY(south);
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  if (!(usableWidth > 0 && usableHeight > 0)) return TILE_COVERAGE_BOUNDS;
  const scale = Math.min(usableWidth / (x1 - x0), usableHeight / (y1 - y0));
  const halfWidth = ((width / scale) * SLACK) / 2;
  const halfHeight = ((height / scale) * SLACK) / 2;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const minW = Math.max(tileW, lngOf(Math.min(x0, cx - halfWidth)));
  const maxE = Math.min(tileE, lngOf(Math.max(x1, cx + halfWidth)));
  const minS = Math.max(tileS, latOf(Math.max(y1, cy + halfHeight)));
  const maxN = Math.min(tileN, latOf(Math.min(y0, cy - halfHeight)));
  return [
    [minW, minS],
    [maxE, maxN],
  ];
}
