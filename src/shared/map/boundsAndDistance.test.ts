// US-MAP-04.4 (ngoài khung Vườn) và US-MAP-03.6 (khoảng cách chim bay ước tính) (specs/015-park-map tasks T011).
import { describe, expect, it } from 'vitest';
import { isInsideParkBounds, overviewMaxBounds, PARK_BOUNDS, PARK_CENTER } from './bounds';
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
  const [[west, south], [east, north]] = PARK_BOUNDS;

  it('luôn chứa trọn khung Vườn', () => {
    for (const [width, height] of [[390, 724], [844, 340], [1280, 720]] as const) {
      const [[w, s], [e, n]] = overviewMaxBounds(width, height, 24);
      expect(w).toBeLessThanOrEqual(west);
      expect(s).toBeLessThanOrEqual(south);
      expect(e).toBeGreaterThanOrEqual(east);
      expect(n).toBeGreaterThanOrEqual(north);
    }
  });

  it('điện thoại dọc: nới theo chiều dọc để thu nhỏ được tới hết chiều ngang của Vườn', () => {
    const [[w, s], [e, n]] = overviewMaxBounds(390, 724, 24);
    expect(n - s).toBeGreaterThan(north - south);
    expect(w).toBeCloseTo(west, 1);
    expect(e).toBeCloseTo(east, 1);
  });

  it('màn ngang: nới theo chiều ngang', () => {
    const [[w, s], [e, n]] = overviewMaxBounds(844, 340, 24);
    expect(e - w).toBeGreaterThan(east - west);
    expect(n - s).toBeCloseTo(north - south, 1);
  });

  it('khung nhìn không hợp lệ thì dùng khung Vườn', () => {
    expect(overviewMaxBounds(0, 0, 24)).toEqual(PARK_BOUNDS);
  });
});
