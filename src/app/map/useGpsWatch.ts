// GPS cục bộ trên màn bản đồ (spec-Map US-MAP-04, FR-MAP-011, FR-MAP-012, BR-MAP-02, OD-MAP-27; specs/015-park-map
// tasks T041; research R-09). Tự kiểm tra Permissions API (tự bật nếu đã `granted`, lắng nghe đổi quyền khi quay lại từ
// Cài đặt); gọi watchPosition đồng bộ trong click để hợp lệ user gesture trên iOS Safari; tự dự phòng độ chính xác tiêu
// chuẩn khi timeout trong nhà. Đóng bản đồ (unmount) hoặc ẩn trang dừng ngay. Vị trí chỉ nằm trong React state:
// không lưu storage, không log, không gửi đi đâu. Chỉ để tham khảo, không check-in.
import { useCallback, useEffect, useRef, useState } from 'react';
import { isInsideParkBounds, type LatLng } from '../../shared/map/index';

export type GpsPermission = 'prompt' | 'granted' | 'denied' | 'unknown';

export type GpsState =
  | { status: 'off' }
  | { status: 'locating' }
  | { status: 'on'; position: LatLng; accuracy: number; inside: boolean }
  | { status: 'error'; reason: 'denied' | 'unavailable' };

const HIGH_ACCURACY_OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 };
const STANDARD_ACCURACY_OPTIONS: PositionOptions = { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 };

export function useGpsWatch(): {
  state: GpsState;
  permission: GpsPermission;
  enable: () => void;
  retry: () => void;
} {
  const [state, setState] = useState<GpsState>({ status: 'off' });
  const [permission, setPermission] = useState<GpsPermission>('unknown');
  const watchId = useRef<number | null>(null);
  const wanted = useRef(false);
  const hasFix = useRef(false);
  const usedFallback = useRef(false);

  const stop = useCallback(() => {
    if (watchId.current === null) return;
    navigator.geolocation?.clearWatch(watchId.current);
    watchId.current = null;
  }, []);

  const startWatch = useCallback(
    (highAccuracy: boolean) => {
      if (watchId.current !== null) return;
      const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
      if (!geolocation) {
        setState({ status: 'error', reason: 'unavailable' });
        return;
      }
      watchId.current = geolocation.watchPosition(
        ({ coords }) => {
          hasFix.current = true;
          const position = { lat: coords.latitude, lng: coords.longitude };
          setPermission('granted');
          setState({ status: 'on', position, accuracy: coords.accuracy, inside: isInsideParkBounds(position) });
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            wanted.current = false;
            hasFix.current = false;
            stop();
            setPermission('denied');
            setState({ status: 'error', reason: 'denied' });
            return;
          }
          // Trong nhà (GPS vệ tinh yếu): thử 1 lượt dự phòng bằng định vị Wi-Fi/mạng trước khi báo lỗi (OD-MAP-27)
          if (highAccuracy && !hasFix.current && !usedFallback.current) {
            usedFallback.current = true;
            stop();
            startWatch(false);
            return;
          }
          // Mất tín hiệu hoặc hết giờ: báo, vẫn chờ lần đo sau
          setState({ status: 'error', reason: 'unavailable' });
        },
        highAccuracy ? HIGH_ACCURACY_OPTIONS : STANDARD_ACCURACY_OPTIONS,
      );
    },
    [stop],
  );

  const enable = useCallback(() => {
    if (wanted.current && watchId.current !== null) return;
    wanted.current = true;
    usedFallback.current = false;
    setState((current) => (current.status === 'on' ? current : { status: 'locating' }));
    startWatch(true);
  }, [startWatch]);

  const retry = useCallback(() => {
    stop();
    wanted.current = false;
    hasFix.current = false;
    enable();
  }, [enable, stop]);

  // Kiểm tra trạng thái quyền sẵn có: nếu đã cấp từ trước thì bật luôn, không bắt hỏi lại (OD-MAP-26, OD-MAP-27)
  useEffect(() => {
    const permissions = typeof navigator === 'undefined' ? undefined : navigator.permissions;
    if (!permissions?.query) return undefined;
    let disposed = false;
    let statusObj: PermissionStatus | null = null;

    const applyPermission = (next: PermissionState) => {
      if (disposed) return;
      setPermission(next);
      if (next === 'granted') {
        enable();
      } else if (next === 'denied' && wanted.current) {
        wanted.current = false;
        hasFix.current = false;
        stop();
        setState({ status: 'error', reason: 'denied' });
      }
    };

    const onChange = () => {
      if (statusObj) applyPermission(statusObj.state);
    };

    void permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (disposed) return;
        statusObj = result;
        setPermission(result.state);
        if (result.state === 'granted') enable();
        result.addEventListener?.('change', onChange);
      })
      .catch(() => {
        // Một số trình duyệt / WebView không hỗ trợ query('geolocation')
      });

    return () => {
      disposed = true;
      statusObj?.removeEventListener?.('change', onChange);
    };
  }, [enable, stop]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else if (wanted.current) startWatch(!usedFallback.current);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [startWatch, stop]);

  return { state, permission, enable, retry };
}
