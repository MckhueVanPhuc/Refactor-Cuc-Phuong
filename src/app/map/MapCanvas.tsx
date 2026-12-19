// Bản đồ nền Hybrid 2 tầng bằng MapLibre GL JS (spec-Map US-MAP-02, FR-MAP-006, OD-MAP-24; specs/015-park-map
// tasks T032; research R-01…R-03): online dùng OpenFreeMap `liberty` toàn Việt Nam, offline tự dùng PMTiles Cúc Phương.
// Chỉ chunk lazy `map` import file này. Không control `+/-`, không attribution mặc định (MapOverlay tự hiện nguồn);
// thiếu WebGL hoặc không nạp được cả dữ liệu offline → onError (MSG-MAP-014).
import { addProtocol, Map as MapLibreMap, Marker, setWorkerUrl, type AddProtocolAction } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre 6 tìm worker cạnh file của nó (import.meta.url); sau khi bundle file đó không còn, nên Vite đóng gói worker
// thành asset riêng (precache qua globPatterns **/*.js) và trỏ MapLibre tới đó.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  overviewMaxBounds,
  PARK_MAX_ZOOM,
  PARK_MIN_ZOOM,
  PARK_VIEW_BOUNDS,
  VIETNAM_BOUNDS,
  VIETNAM_MAX_ZOOM,
  VIETNAM_MIN_ZOOM,
  type LatLng,
  type MapLanguage,
  type MappedParkCheckpoint,
} from '../../shared/map/index';
import { ensurePmtilesProtocol } from '../../shared/map/pmtilesSource';
import { buildOfflineStyle, resolveInitialMapStyle, type MapMode } from './hybridStyle';
import styles from './MapOverlay.module.css';

export type { MapMode };

/** Đệm ngang 0 để mép trái/phải bản đồ luôn sát khung điện thoại; đệm trên gọn theo thanh chip điểm dừng (OD-MAP-27). */
const OVERVIEW_PADDING = { top: 64, bottom: 24, left: 0, right: 0 };
const OVERVIEW_MAX_PADDING = 0;
const FLY_ZOOM = 15;
const POINT_FLY_ZOOM = 14.5;
/** Chỉ cho phép xoay bản đồ khi phóng đủ sâu hoặc đang focus 1 điểm, giới hạn ±45° để không lộ rìa trắng (OD-MAP-16). */
const ROTATE_MIN_ZOOM = 13.5;
const MAX_FOCUS_BEARING = 45;
/** Từ zoom này trở lên, hiện thẻ pill nhãn HTML dưới mũi nhọn pin (1 nguồn nhãn duy nhất — OD-MAP-19). */
const PILL_LABEL_MIN_ZOOM = 13.2;

export type MapCanvasHandle = {
  resetNorth: () => void;
  fitPark: () => void;
  flyTo: (position: LatLng) => void;
  /** Phóng tới một điểm dừng, đặt pin giữa phần bản đồ còn trống (px từ mép trên, giữa thanh chọn và Bottom Sheet; OD-MAP-14). */
  flyToPoint: (position: LatLng, visible: { top: number; bottom: number }) => void;
};

export type MapCanvasProps = {
  /** Điểm dừng có tọa độ (OD-MAP-11); mỗi điểm là một marker HTML do React render qua portal. */
  points: readonly MappedParkCheckpoint[];
  /** Ngôn ngữ của nhãn tên điểm vẽ trên bản đồ. */
  language: MapLanguage;
  /** Đang focus vào 1 điểm dừng: cho phép xoay trong giới hạn an toàn ±45° (OD-MAP-16). */
  focusActive: boolean;
  /** Vị trí GPS cục bộ của du khách (chấm xanh + vòng sai số); null khi GPS tắt (US-MAP-04.3). */
  user: { position: LatLng; accuracy: number } | null;
  renderPoint: (point: MappedParkCheckpoint) => ReactNode;
  onReady: (handle: MapCanvasHandle) => void;
  onModeChange?: (mode: MapMode) => void;
  onBearingChange: (bearing: number) => void;
  /** Thay đổi trạng thái zoom để hiện nhãn pill HTML khi phóng đủ gần (OD-MAP-19). */
  onPillLabelsChange?: (show: boolean) => void;
  /** Chạm nền bản đồ (không trúng điểm nào): đóng thẻ điểm dừng. */
  onBackgroundClick: () => void;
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

/** Mét trên một điểm ảnh CSS ở vĩ độ và mức zoom (tile 512 của MapLibre). */
const EARTH_CIRCUMFERENCE_METERS = 40_075_016.686;
const metersPerPixel = (lat: number, zoom: number) => (EARTH_CIRCUMFERENCE_METERS * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);

/** URL tương đối của style/glyphs → tuyệt đối theo origin (worker của MapLibre không có trang để làm gốc). */
const absolute = (url: string) => new URL(url, window.location.origin).href;

export function MapCanvas({
  points,
  focusActive,
  user,
  renderPoint,
  onReady,
  onModeChange,
  onBearingChange,
  onPillLabelsChange,
  onBackgroundClick,
  onError,
}: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onModeChange, onBearingChange, onPillLabelsChange, onBackgroundClick, onError });
  callbacks.current = { onReady, onModeChange, onBearingChange, onPillLabelsChange, onBackgroundClick, onError };
  const focusRef = useRef(focusActive);
  focusRef.current = focusActive;
  const modeRef = useRef<MapMode>('offline');
  const initialPoints = useRef(points);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [markerElements, setMarkerElements] = useState<ReadonlyMap<string, HTMLElement> | null>(null);

  // Chấm xanh vị trí + vòng sai số (bán kính theo mét đổi ra điểm ảnh ở mức zoom hiện tại)
  const userMarker = useRef<{ marker: Marker; element: HTMLElement } | null>(null);
  const userRef = useRef(user);
  userRef.current = user;
  const ready = markerElements !== null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    if (!user) {
      userMarker.current?.marker.remove();
      userMarker.current = null;
      return undefined;
    }
    if (!userMarker.current) {
      const element = document.createElement('div');
      element.className = styles.gps ?? '';
      element.setAttribute('aria-hidden', 'true');
      const ring = document.createElement('span');
      ring.className = styles.gpsAccuracy ?? '';
      const dot = document.createElement('span');
      dot.className = styles.gpsDot ?? '';
      element.append(ring, dot);
      userMarker.current = { marker: new Marker({ element, anchor: 'center' }).setLngLat([user.position.lng, user.position.lat]).addTo(map), element };
    }
    const current = userMarker.current;
    current.marker.setLngLat([user.position.lng, user.position.lat]);
    const updateAccuracy = () => {
      const latest = userRef.current;
      if (!latest) return;
      const diameter = (2 * latest.accuracy) / metersPerPixel(latest.position.lat, map.getZoom());
      current.element.style.setProperty('--gps-accuracy-size', `${Math.round(diameter)}px`);
    };
    updateAccuracy();
    map.on('zoom', updateAccuracy);
    return () => {
      map.off('zoom', updateAccuracy);
    };
  }, [user, ready]);

  useEffect(
    () => () => {
      userMarker.current?.marker.remove();
      userMarker.current = null;
    },
    [],
  );

  // Bật/tắt xoay bản đồ: chế độ online cho xoay tự do; offline chỉ xoay khi focus điểm dừng hoặc phóng đủ sâu (OD-MAP-16, OD-MAP-24)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const allow = modeRef.current === 'online' || focusActive || map.getZoom() >= ROTATE_MIN_ZOOM;
    if (allow) {
      map.dragRotate.enable();
      map.touchZoomRotate.enableRotation();
    } else {
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
      if (Math.abs(map.getBearing()) >= 0.5) map.resetNorth({ duration: 200 });
    }
  }, [focusActive, ready]);

  useEffect(() => {
    let map: MapLibreMap | null = null;
    let disposed = false;
    let fallingBack = false;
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

    const onWindowOffline = () => {
      if (disposed || !map || modeRef.current === 'offline' || fallingBack) return;
      void switchToOffline(map);
    };

    const syncRotationPolicy = (current: MapLibreMap) => {
      const allow = modeRef.current === 'online' || focusRef.current || current.getZoom() >= ROTATE_MIN_ZOOM;
      if (allow) {
        current.dragRotate.enable();
        current.touchZoomRotate.enableRotation();
      } else {
        current.dragRotate.disable();
        current.touchZoomRotate.disableRotation();
        if (Math.abs(current.getBearing()) >= 0.5) current.resetNorth({ duration: 200 });
      }
      callbacks.current.onPillLabelsChange?.(current.getZoom() >= PILL_LABEL_MIN_ZOOM);
    };

    const switchToOffline = async (current: MapLibreMap) => {
      if (fallingBack || disposed) return;
      fallingBack = true;
      try {
        await ensurePmtilesProtocol((name, handler) => addProtocol(name, handler as AddProtocolAction));
        if (disposed) return;
        modeRef.current = 'offline';
        callbacks.current.onModeChange?.('offline');
        current.setStyle(buildOfflineStyle());
        current.setMinZoom(PARK_MIN_ZOOM);
        current.setMaxZoom(PARK_MAX_ZOOM);
        const host = current.getContainer();
        current.setMaxBounds(overviewMaxBounds(host.clientWidth, host.clientHeight, OVERVIEW_MAX_PADDING));
        syncRotationPolicy(current);
      } catch {
        fail();
      } finally {
        fallingBack = false;
      }
    };

    const init = async () => {
      const resolved = await resolveInitialMapStyle();
      if (disposed || !container.current) return;
      if (resolved.mode === 'offline') {
        await ensurePmtilesProtocol((name, handler) => addProtocol(name, handler as AddProtocolAction));
        if (disposed || !container.current) return;
      }
      modeRef.current = resolved.mode;
      callbacks.current.onModeChange?.(resolved.mode);

      let loaded = false;
      const isOnlineMode = resolved.mode === 'online';
      try {
        map = new MapLibreMap({
          container: container.current,
          style: resolved.style,
          transformRequest: (url: string) => ({ url: absolute(url) }),
          bounds: PARK_VIEW_BOUNDS,
          fitBoundsOptions: { padding: OVERVIEW_PADDING },
          // Online: mở rộng toàn Việt Nam; Offline: khóa gọn trong vùng tile Cúc Phương (OD-MAP-13, OD-MAP-24)
          maxBounds: isOnlineMode
            ? VIETNAM_BOUNDS
            : overviewMaxBounds(container.current.clientWidth, container.current.clientHeight, OVERVIEW_MAX_PADDING),
          minZoom: isOnlineMode ? VIETNAM_MIN_ZOOM : PARK_MIN_ZOOM,
          maxZoom: isOnlineMode ? VIETNAM_MAX_ZOOM : PARK_MAX_ZOOM,
          attributionControl: false,
          dragRotate: isOnlineMode,
          pitchWithRotate: false,
          touchPitch: false,
        });
        if (!isOnlineMode) map.touchZoomRotate.disableRotation();
      } catch {
        fail();
        return;
      }
      const current = map;
      window.addEventListener('offline', onWindowOffline);

      const finishSetup = () => {
        if (loaded || disposed) return;
        loaded = true;
        const elements = new Map<string, HTMLElement>();
        for (const point of initialPoints.current) {
          const element = document.createElement('div');
          element.className = styles.marker ?? '';
          // Neo đáy để mũi nhọn pin đặt đúng tọa độ GPS, giải phóng khoảng dưới cho nhãn tên (OD-MAP-19)
          new Marker({ element, anchor: 'bottom' }).setLngLat([point.position.lng, point.position.lat]).addTo(current);
          elements.set(point.checkpointId, element);
        }
        setMarkerElements(elements);
        mapRef.current = current;
        syncRotationPolicy(current);
        callbacks.current.onReady({
          resetNorth: () => current.resetNorth(),
          fitPark: () => {
            current.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
            current.fitBounds(PARK_VIEW_BOUNDS, { padding: OVERVIEW_PADDING, bearing: 0 });
          },
          flyTo: ({ lat, lng }) => current.flyTo({ center: [lng, lat], zoom: Math.max(current.getZoom(), FLY_ZOOM) }),
          flyToPoint: ({ lat, lng }, visible) => {
            // Không đo getCanvasContainer(): phần tử đó luôn cao 0
            const height = current.getContainer().clientHeight;
            const pinHeight = elements.values().next().value?.offsetHeight ?? 0;
            // Tọa độ nằm ở mũi nhọn, nên mũi nhọn thấp hơn tâm pin nửa chiều cao pin
            const tipY = (visible.top + visible.bottom + pinHeight) / 2;
            // Dùng `offset` thay vì `padding` để không giữ padding đáy trên map instance khi thu về Toàn cảnh
            current.flyTo({
              center: [lng, lat],
              zoom: Math.max(current.getZoom(), POINT_FLY_ZOOM),
              offset: [0, Math.round(tipY - height / 2)],
            });
          },
        });
      };

      current.on('load', finishSetup);
      current.on('error', () => {
        if (loaded) return;
        // Đang nạp nền online mà gặp lỗi mạng/tile → chuyển mượt sang offline Cúc Phương trước khi báo lỗi (OD-MAP-24)
        if (modeRef.current === 'online') {
          void switchToOffline(current).then(() => {
            if (!loaded && !disposed) current.once('style.load', finishSetup);
          });
          return;
        }
        fail();
      });
      current.on('zoomend', () => syncRotationPolicy(current));
      current.on('rotate', () => {
        const bearing = current.getBearing();
        if (modeRef.current === 'online') {
          callbacks.current.onBearingChange(bearing);
          return;
        }
        const allow = focusRef.current || current.getZoom() >= ROTATE_MIN_ZOOM;
        if (!allow) {
          if (Math.abs(bearing) >= 0.1) current.setBearing(0);
          callbacks.current.onBearingChange(0);
          return;
        }
        if (Math.abs(bearing) > MAX_FOCUS_BEARING) {
          const clamped = Math.sign(bearing) * MAX_FOCUS_BEARING;
          current.setBearing(clamped);
          callbacks.current.onBearingChange(clamped);
          return;
        }
        callbacks.current.onBearingChange(bearing);
      });
      current.on('click', () => callbacks.current.onBackgroundClick());
      // Xoay máy / đổi cỡ cửa sổ: tính lại khung giới hạn khi đang ở chế độ offline
      current.on('resize', () => {
        if (modeRef.current !== 'offline') return;
        const host = current.getContainer();
        current.setMaxBounds(overviewMaxBounds(host.clientWidth, host.clientHeight, OVERVIEW_MAX_PADDING));
      });
    };

    void init().catch(fail);
    return () => {
      disposed = true;
      window.removeEventListener('offline', onWindowOffline);
      mapRef.current = null;
      map?.remove();
    };
  }, []);

  return (
    <div ref={container} className={styles.canvas}>
      {markerElements &&
        points.map((point) => {
          const element = markerElements.get(point.checkpointId);
          return element ? createPortal(renderPoint(point), element, point.checkpointId) : null;
        })}
    </div>
  );
}
