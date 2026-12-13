// GPS cục bộ trên màn bản đồ (spec-Map US-MAP-04, FR-MAP-011, FR-MAP-012, BR-MAP-02; specs/015-park-map tasks T041;
// research R-09). Mặc định tắt; chỉ gọi geolocation khi du khách bấm bật. Hook sống trong MapOverlay nên đóng bản đồ
// (unmount) dừng theo dõi ngay; ẩn trang cũng dừng, hiện lại thì theo dõi tiếp. Vị trí chỉ nằm trong React state:
// không lưu storage, không log, không gửi đi đâu. Chỉ để tham khảo, không check-in.
import { useCallback, useEffect, useRef, useState } from 'react';
import { isInsideParkBounds, type LatLng } from '../../shared/map/index';

export type GpsState =
  | { status: 'off' }
  | { status: 'locating' }
  | { status: 'on'; position: LatLng; accuracy: number; inside: boolean }
  | { status: 'error'; reason: 'denied' | 'unavailable' };

const OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 };

export function useGpsWatch(): { state: GpsState; enable: () => void } {
  const [state, setState] = useState<GpsState>({ status: 'off' });
  const watchId = useRef<number | null>(null);
  const wanted = useRef(false);

  const stop = useCallback(() => {
    if (watchId.current === null) return;
    navigator.geolocation?.clearWatch(watchId.current);
    watchId.current = null;
  }, []);

  const start = useCallback(() => {
    if (watchId.current !== null) return;
    const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geolocation) {
      setState({ status: 'error', reason: 'unavailable' });
      return;
    }
    watchId.current = geolocation.watchPosition(
      ({ coords }) => {
        const position = { lat: coords.latitude, lng: coords.longitude };
        setState({ status: 'on', position, accuracy: coords.accuracy, inside: isInsideParkBounds(position) });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          wanted.current = false;
          stop();
          setState({ status: 'error', reason: 'denied' });
          return;
        }
        // Mất tín hiệu hoặc hết giờ: báo, vẫn chờ lần đo sau
        setState({ status: 'error', reason: 'unavailable' });
      },
      OPTIONS,
    );
  }, [stop]);

  const enable = useCallback(() => {
    if (wanted.current && watchId.current !== null) return;
    wanted.current = true;
    setState((current) => (current.status === 'on' ? current : { status: 'locating' }));
    start();
  }, [start]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else if (wanted.current) start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [start, stop]);

  return { state, enable };
}
