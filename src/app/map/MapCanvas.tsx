// Bản đồ nền VQG Cúc Phương bằng MapLibre GL JS + PMTiles offline (spec-Map US-MAP-02, FR-MAP-006; specs/015-park-map
// tasks T032; research R-01…R-03). Chỉ chunk lazy `map` import file này. Không control `+/-`, không attribution mặc định
// (MapOverlay tự hiện "© OpenStreetMap"); thiếu WebGL hoặc không nạp được dữ liệu → onError (MSG-MAP-014).
import { addProtocol, Map as MapLibreMap, setWorkerUrl, type AddProtocolAction } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre 6 tìm worker cạnh file của nó (import.meta.url); sau khi bundle file đó không còn, nên Vite đóng gói worker
// thành asset riêng (precache qua globPatterns **/*.js) và trỏ MapLibre tới đó.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef } from 'react';
import { PARK_BOUNDS, PARK_MAX_ZOOM, PARK_MIN_ZOOM, type LatLng } from '../../shared/map/index';
import { ensurePmtilesProtocol } from '../../shared/map/pmtilesSource';
import styles from './MapOverlay.module.css';

const STYLE_URL = '/assets/map/style.json';
/** Khoảng đệm khi thu về toàn Vườn (đơn vị điểm ảnh CSS của MapLibre). */
const OVERVIEW_PADDING = 24;
const FLY_ZOOM = 15;

export type MapCanvasHandle = {
  resetNorth: () => void;
  fitPark: () => void;
  flyTo: (position: LatLng) => void;
};

export type MapCanvasProps = {
  onReady: (handle: MapCanvasHandle) => void;
  onBearingChange: (bearing: number) => void;
  onError: () => void;
};

let workerConfigured = false;

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** URL tương đối của style/glyphs → tuyệt đối theo origin (worker của MapLibre không có trang để làm gốc). */
const absolute = (url: string) => new URL(url, window.location.origin).href;

export function MapCanvas({ onReady, onBearingChange, onError }: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onBearingChange, onError });
  callbacks.current = { onReady, onBearingChange, onError };

  useEffect(() => {
    let map: MapLibreMap | null = null;
    let disposed = false;
    const fail = () => {
      if (!disposed) callbacks.current.onError();
    };
    if (!hasWebGL()) {
      fail();
      return undefined;
    }
    if (!workerConfigured) {
      setWorkerUrl(workerUrl);
      workerConfigured = true;
    }
    ensurePmtilesProtocol((name, handler) => addProtocol(name, handler as AddProtocolAction)).then(() => {
      if (disposed || !container.current) return;
      let loaded = false;
      try {
        map = new MapLibreMap({
          container: container.current,
          style: absolute(STYLE_URL),
          transformRequest: (url) => ({ url: absolute(url) }),
          bounds: PARK_BOUNDS,
          fitBoundsOptions: { padding: OVERVIEW_PADDING },
          maxBounds: PARK_BOUNDS,
          minZoom: PARK_MIN_ZOOM,
          maxZoom: PARK_MAX_ZOOM,
          attributionControl: false,
          pitchWithRotate: false,
          touchPitch: false,
        });
      } catch {
        fail();
        return;
      }
      const current = map;
      current.on('load', () => {
        loaded = true;
        callbacks.current.onReady({
          resetNorth: () => current.resetNorth(),
          fitPark: () => current.fitBounds(PARK_BOUNDS, { padding: OVERVIEW_PADDING, bearing: current.getBearing() }),
          flyTo: ({ lat, lng }) => current.flyTo({ center: [lng, lat], zoom: Math.max(current.getZoom(), FLY_ZOOM) }),
        });
      });
      current.on('error', () => {
        if (!loaded) fail();
      });
      current.on('rotate', () => callbacks.current.onBearingChange(current.getBearing()));
    }, fail);
    return () => {
      disposed = true;
      map?.remove();
    };
  }, []);

  return <div ref={container} className={styles.canvas} />;
}
