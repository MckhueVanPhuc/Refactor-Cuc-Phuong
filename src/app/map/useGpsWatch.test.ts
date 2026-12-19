// US-MAP-04, FR-MAP-011, FR-MAP-012, SC-MAP-004: GPS cục bộ mặc định tắt, chỉ chạy khi du khách bật và bản đồ đang mở,
// dừng khi đóng/ẩn trang, phân biệt trong/ngoài Vườn, xử lý lỗi (specs/015-park-map tasks T040).
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGpsWatch } from './useGpsWatch';

type Success = (position: { coords: { latitude: number; longitude: number; accuracy: number } }) => void;
type Failure = (error: { code: number; PERMISSION_DENIED: 1; POSITION_UNAVAILABLE: 2; TIMEOUT: 3 }) => void;

const geo = vi.hoisted(() => ({
  watchPosition: vi.fn(),
  clearWatch: vi.fn(),
  success: undefined as undefined | Success,
  failure: undefined as undefined | Failure,
}));

const fix = (latitude: number, longitude: number, accuracy = 12) =>
  act(() => geo.success!({ coords: { latitude, longitude, accuracy } }));
const fail = (code: 1 | 2 | 3) => act(() => geo.failure!({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }));
const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

beforeEach(() => {
  geo.watchPosition.mockReset().mockImplementation((success: Success, failure: Failure) => {
    geo.success = success;
    geo.failure = failure;
    return 42;
  });
  geo.clearWatch.mockReset();
  vi.stubGlobal('navigator', { ...navigator, geolocation: { watchPosition: geo.watchPosition, clearWatch: geo.clearWatch } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  setHidden(false);
});

describe('useGpsWatch', () => {
  it('mặc định tắt: không gọi geolocation khi chưa bật', () => {
    const { result } = renderHook(() => useGpsWatch());
    expect(result.current.state).toEqual({ status: 'off' });
    expect(geo.watchPosition).not.toHaveBeenCalled();
  });

  it('bật mới gọi watchPosition; trong Vườn có vị trí, sai số và cờ trong Vườn', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    expect(result.current.state).toEqual({ status: 'locating' });
    fix(20.25, 105.715, 18);
    expect(result.current.state).toEqual({ status: 'on', position: { lat: 20.25, lng: 105.715 }, accuracy: 18, inside: true });
  });

  it('ở Hà Nội: báo ngoài Vườn', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    fix(21.0285, 105.8542);
    expect(result.current.state).toMatchObject({ status: 'on', inside: false });
  });

  it('bật nhiều lần chỉ một watch', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    act(() => result.current.enable());
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
  });

  it('đóng bản đồ (unmount) gọi clearWatch ngay', () => {
    const { result, unmount } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    unmount();
    expect(geo.clearWatch).toHaveBeenCalledWith(42);
  });

  it('ẩn trang thì dừng theo dõi, hiện lại thì theo dõi tiếp', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    setHidden(true);
    expect(geo.clearWatch).toHaveBeenCalledWith(42);
    setHidden(false);
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
  });

  it('ẩn trang khi GPS đang tắt thì không bật', () => {
    renderHook(() => useGpsWatch());
    setHidden(true);
    setHidden(false);
    expect(geo.watchPosition).not.toHaveBeenCalled();
  });

  it('từ chối quyền: báo lỗi quyền và dừng theo dõi', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    fail(1);
    expect(result.current.state).toEqual({ status: 'error', reason: 'denied' });
    expect(geo.clearWatch).toHaveBeenCalledWith(42);
  });

  it.each([2, 3] as const)('mã lỗi %i lần đầu: tự dự phòng độ chính xác tiêu chuẩn; lỗi tiếp mới báo không lấy được vị trí (OD-MAP-27)', (code) => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    expect(geo.watchPosition.mock.calls[0]?.[2]).toMatchObject({ enableHighAccuracy: true });

    // Lần lỗi đầu tiên: tự chuyển sang định vị tiêu chuẩn (Wi-Fi/mạng trong nhà), chưa báo lỗi
    fail(code);
    expect(geo.clearWatch).toHaveBeenCalledWith(42);
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(geo.watchPosition.mock.calls[1]?.[2]).toMatchObject({ enableHighAccuracy: false });
    expect(result.current.state).toEqual({ status: 'locating' });

    // Lần dự phòng cũng lỗi: báo unavailable nhưng vẫn chờ tín hiệu
    fail(code);
    expect(result.current.state).toEqual({ status: 'error', reason: 'unavailable' });
    fix(20.25, 105.715);
    expect(result.current.state).toMatchObject({ status: 'on', inside: true });
  });

  it('tự bật định vị ngay nếu Permissions API báo đã granted và lắng nghe khi quyền đổi (OD-MAP-26, OD-MAP-27)', async () => {
    let listener: (() => void) | undefined;
    const permStatus = {
      state: 'prompt' as PermissionState,
      addEventListener: vi.fn((_event: string, cb: () => void) => {
        listener = cb;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { watchPosition: geo.watchPosition, clearWatch: geo.clearWatch },
      permissions: { query: vi.fn().mockResolvedValue(permStatus) },
    });

    const { result } = renderHook(() => useGpsWatch());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.permission).toBe('prompt');
    expect(geo.watchPosition).not.toHaveBeenCalled();

    // Khi người dùng cấp quyền trong Cài đặt rồi quay lại tab: tự bật định vị
    permStatus.state = 'granted';
    act(() => listener?.());
    expect(result.current.permission).toBe('granted');
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
  });

  it('retry xóa watch cũ và thử định vị lại từ đầu với độ chính xác cao', () => {
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    fail(1);
    expect(result.current.state).toEqual({ status: 'error', reason: 'denied' });
    act(() => result.current.retry());
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(result.current.state).toEqual({ status: 'locating' });
  });

  it('trình duyệt không có geolocation: báo không lấy được vị trí', () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: undefined });
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    expect(result.current.state).toEqual({ status: 'error', reason: 'unavailable' });
  });

  it('không ghi tọa độ vào localStorage hay sessionStorage', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { result } = renderHook(() => useGpsWatch());
    act(() => result.current.enable());
    fix(20.25, 105.715);
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});
