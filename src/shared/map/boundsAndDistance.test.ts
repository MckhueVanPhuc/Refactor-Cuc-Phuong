// US-MAP-04.4 (ngoài khung Vườn) và US-MAP-03.6 (khoảng cách chim bay ước tính) (specs/015-park-map tasks T011).
import { describe, expect, it } from 'vitest';
import { isInsideParkBounds, overviewMaxBounds, PARK_BOUNDS, PARK_CENTER, PARK_VIEW_BOUNDS, TILE_COVERAGE_BOUNDS, VIETNAM_BOUNDS } from './bounds';
import { formatApproxDistance, haversineMeters } from './distance';

describe('isInsideParkBounds', () => {
  it('trụ sở VQG và Bống nằm trong khung Vườn', () => {
    expect(isInsideParkBounds({ lat: 20.25, lng: 105.715 })).toBe(true);
    expect(isInsideParkBounds({ lat: 20.3483, lng: 105.5978 })).toBe(true);
  });

  it('Hà Nội và Ninh Bình thành phố nằm ngoài khung Vườn', () => {
    expect(isInsideParkBounds({ lat: 21.0285, lng: 105.8542 })).toBe(false);
    expect(isInsideParkBounds({ lat: 20.2506, lng: 105.9745 })).toBe(false);
  });

  it('tâm khung nằm trong khung; khung là [tây-nam, đông-bắc]', () => {
    const [[west, south], [east, north]] = PARK_BOUNDS;
    expect(west).toBeLessThan(east);
    expect(south).toBeLessThan(north);
    expect(isInsideParkBounds({ lat: PARK_CENTER[1], lng: PARK_CENTER[0] })).toBe(true);
  });

  it('tọa độ không hợp lệ không nằm trong Vườn', () => {
    expect(isInsideParkBounds({ lat: Number.NaN, lng: 105.7 })).toBe(false);
  });

  it('VIETNAM_BOUNDS bao phủ Hà Nội, Cúc Phương, Đà Nẵng và TP.HCM (OD-MAP-24)', () => {
    const [[west, south], [east, north]] = VIETNAM_BOUNDS;
    for (const [lat, lng] of [
      [21.0285, 105.8542], // Hà Nội
      [20.25, 105.715], // Cúc Phương
      [16.0544, 108.2022], // Đà Nẵng
      [10.8231, 106.6297], // TP.HCM
    ] as const) {
      expect(lng).toBeGreaterThan(west);
      expect(lng).toBeLessThan(east);
      expect(lat).toBeGreaterThan(south);
      expect(lat).toBeLessThan(north);
    }
  });
});

describe('haversineMeters', () => {
  it('1 độ vĩ ≈ 111,2 km', () => {
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, -1);
  });

  it('cùng một điểm là 0 m', () => {
    expect(haversineMeters({ lat: 20.3, lng: 105.6 }, { lat: 20.3, lng: 105.6 })).toBe(0);
  });

  it('Bống → trụ sở khoảng 16 km', () => {
    const meters = haversineMeters({ lat: 20.3483, lng: 105.5978 }, { lat: 20.25, lng: 105.7151 });
    expect(meters).toBeGreaterThan(15_500);
    expect(meters).toBeLessThan(17_000);
  });
});

describe('formatApproxDistance', () => {
  it('dưới 1 km làm tròn tới 10 m', () => {
    expect(formatApproxDistance(44, 'vi')).toBe('40 m');
    expect(formatApproxDistance(126, 'en')).toBe('130 m');
  });

  it('dưới 10 km một chữ số thập phân theo ngôn ngữ', () => {
    expect(formatApproxDistance(1234, 'vi')).toBe('1,2 km');
    expect(formatApproxDistance(1234, 'en')).toBe('1.2 km');
    expect(formatApproxDistance(995, 'en')).toBe('1.0 km');
  });

  it('từ 10 km làm tròn tới km', () => {
    expect(formatApproxDistance(16_420, 'vi')).toBe('16 km');
  });

  it('khoảng cách rất gần vẫn hiện tối thiểu 10 m', () => {
    expect(formatApproxDistance(2, 'vi')).toBe('10 m');
  });
});

describe('overviewMaxBounds', () => {
  const [[tileW, tileS], [tileE, tileN]] = TILE_COVERAGE_BOUNDS;
  const [[viewW, viewS], [viewE, viewN]] = PARK_VIEW_BOUNDS;

  it('luôn nằm gọn trong vùng tile có dữ liệu (không hở khoảng trắng) và chứa trọn khung nhìn Vườn', () => {
    for (const [width, height] of [[390, 724], [844, 340], [1280, 720]] as const) {
      const [[w, s], [e, n]] = overviewMaxBounds(width, height, 12);
      expect(w).toBeGreaterThanOrEqual(tileW);
      expect(s).toBeGreaterThanOrEqual(tileS);
      expect(e).toBeLessThanOrEqual(tileE);
      expect(n).toBeLessThanOrEqual(tileN);
      expect(w).toBeLessThanOrEqual(viewW);
      expect(s).toBeLessThanOrEqual(viewS);
      expect(e).toBeGreaterThanOrEqual(viewE);
      expect(n).toBeGreaterThanOrEqual(viewN);
    }
  });

  it('điện thoại dọc: nới theo chiều dọc trong phạm vi tile để thu nhỏ được tới hết chiều ngang của Vườn', () => {
    const [[w, s], [e, n]] = overviewMaxBounds(390, 724, 12);
    expect(n - s).toBeGreaterThan(viewN - viewS);
    expect(w).toBeGreaterThanOrEqual(tileW);
    expect(e).toBeLessThanOrEqual(tileE);
  });

  it('màn ngang: kẹp trong giới hạn tile', () => {
    const [[w, s], [e, n]] = overviewMaxBounds(844, 340, 12);
    expect(w).toBeGreaterThanOrEqual(tileW);
    expect(e).toBeLessThanOrEqual(tileE);
    expect(n - s).toBeCloseTo(viewN - viewS, 1);
  });

  it('khung nhìn không hợp lệ thì dùng vùng tile', () => {
    expect(overviewMaxBounds(0, 0, 12)).toEqual(TILE_COVERAGE_BOUNDS);
  });
});
