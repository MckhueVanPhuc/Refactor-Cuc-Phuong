// Khung VQG Cúc Phương cho `maxBounds`, nút Toàn cảnh và kiểm tra GPS ngoài Vườn (spec-Map US-MAP-02.3, US-MAP-04.4;
// specs/015-park-map tasks T015). Trùng khung cắt `assets/map/cuc-phuong.pmtiles` (research, nhật ký T003): ngoài khung
// không có dữ liệu bản đồ nền.

export type LatLng = { lat: number; lng: number };

/** `[[tây, nam], [đông, bắc]]` theo thứ tự kinh độ, vĩ độ của MapLibre. */
export const PARK_BOUNDS: [[number, number], [number, number]] = [
  [105.47, 20.18],
  [105.8, 20.42],
];

/** `[kinh độ, vĩ độ]` tâm khung. */
export const PARK_CENTER: [number, number] = [105.635, 20.3];
export const PARK_DEFAULT_ZOOM = 11;
/** Mức zoom có dữ liệu trong PMTiles là 10–15; trên 15 MapLibre phóng từ tile 15 (research R-01). */
export const PARK_MIN_ZOOM = 10;
export const PARK_MAX_ZOOM = 18;

export function isInsideParkBounds({ lat, lng }: LatLng): boolean {
  const [[west, south], [east, north]] = PARK_BOUNDS;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}
