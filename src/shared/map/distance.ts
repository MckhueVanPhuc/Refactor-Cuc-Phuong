// Khoảng cách đường chim bay ước tính trên thẻ điểm dừng khi GPS đang bật (spec-Map US-MAP-03.6, MSG-MAP-013;
// specs/015-park-map tasks T015). Chỉ để tham khảo, không dùng để check-in (BR-MAP-02).
import type { LatLng } from './bounds';

export type MapLanguage = 'vi' | 'en';

const EARTH_RADIUS_METERS = 6_371_008.8;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Dưới 1 km làm tròn 10 m (tối thiểu 10 m); dưới 10 km một chữ số thập phân; từ 10 km làm tròn km. */
export function formatApproxDistance(meters: number, language: MapLanguage): string {
  const roundedMeters = Math.max(10, Math.round(meters / 10) * 10);
  if (roundedMeters < 1000) return `${roundedMeters} m`;
  const km = meters / 1000;
  if (km >= 9.95) return `${Math.round(km)} km`;
  const text = km.toFixed(1);
  return `${language === 'vi' ? text.replace('.', ',') : text} km`;
}
