// Bản đồ nền VQG Cúc Phương bằng MapLibre GL JS + PMTiles offline (spec-Map US-MAP-02, FR-MAP-006; specs/015-park-map
// tasks T032; research R-01…R-03). Chỉ chunk lazy `map` import file này. Không control `+/-`, không attribution mặc định
// (MapOverlay tự hiện "© OpenStreetMap"); thiếu WebGL hoặc không nạp được dữ liệu → onError (MSG-MAP-014).
import { addProtocol, Map as MapLibreMap, Marker, setWorkerUrl, type AddProtocolAction, type GeoJSONSource } from 'maplibre-gl';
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
  type LatLng,
  type MapLanguage,
  type MappedParkCheckpoint,
} from '../../shared/map/index';
import { ensurePmtilesProtocol } from '../../shared/map/pmtilesSource';
import styles from './MapOverlay.module.css';

const STYLE_URL = '/assets/map/style.json';
/** Đệm ngang 0 để mép trái/phải bản đồ luôn sát khung điện thoại; đệm trên để Vườn không bị thanh GPS/chip che. */
const OVERVIEW_PADDING = { top: 108, bottom: 24, left: 0, right: 0 };
const OVERVIEW_MAX_PADDING = 0;
const FLY_ZOOM = 15;
const POINT_FLY_ZOOM = 14.5;
/** Chỉ cho phép xoay bản đồ khi phóng đủ sâu hoặc đang focus 1 điểm, giới hạn ±45° để không lộ rìa trắng (OD-MAP-16). */
const ROTATE_MIN_ZOOM = 13.5;
const MAX_FOCUS_BEARING = 45;
/** Từ zoom này trở lên, thẻ pill nhãn HTML dưới mũi nhọn pin thay cho lớp chữ MapLibre (OD-MAP-19). */
const PILL_LABEL_MIN_ZOOM = 12.8;
/** Nguồn GeoJSON của lớp nhãn `park-point-labels` trong style.json: MapLibre tự né va chạm giữa các nhãn. */
const POINT_SOURCE = 'park-points';

type LabelData = Parameters<GeoJSONSource['setData']>[0];

function pointLabels(points: readonly MappedParkCheckpoint[], language: MapLanguage): LabelData {
  return {
    type: 'FeatureCollection',
    features: points.map((point) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [point.position.lng, point.position.lat] },
      properties: { id: point.checkpointId, label: point.name[language] },
    })),
  };
}

export type MapCanvasHandle = {
  resetNorth: () => void;
  fitPark: () => void;
  flyTo: (position: LatLng) => void;
  /** Phóng tới một điểm dừng và đẩy tâm lên nửa trên để không bị Bottom Sheet che (OD-MAP-14). */
  flyToPoint: (position: LatLng) => void;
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
  language,
  focusActive,
  user,
  renderPoint,
  onReady,
  onBearingChange,
  onPillLabelsChange,
  onBackgroundClick,
  onError,
}: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReady, onBearingChange, onPillLabelsChange, onBackgroundClick, onError });
  callbacks.current = { onReady, onBearingChange, onPillLabelsChange, onBackgroundClick, onError };
  const focusRef = useRef(focusActive);
  focusRef.current = focusActive;
  const initialPoints = useRef(points);
  const labelData = useRef(pointLabels(points, language));
  labelData.current = pointLabels(points, language);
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

  // Đổi VI/EN khi đang mở: cập nhật nhãn ngay
  useEffect(() => {
    mapRef.current?.getSource<GeoJSONSource>(POINT_SOURCE)?.setData(pointLabels(points, language));
  }, [points, language]);

  // Bật/tắt xoay bản đồ theo trạng thái focus điểm dừng hoặc mức zoom (OD-MAP-16)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const allow = focusActive || map.getZoom() >= ROTATE_MIN_ZOOM;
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
          bounds: PARK_VIEW_BOUNDS,
          fitBoundsOptions: { padding: OVERVIEW_PADDING },
          // Khóa kéo gọn trong vùng tile có dữ liệu để không hở khoảng trắng mép (OD-MAP-13)
          maxBounds: overviewMaxBounds(container.current.clientWidth, container.current.clientHeight, OVERVIEW_MAX_PADDING),
          minZoom: PARK_MIN_ZOOM,
          maxZoom: PARK_MAX_ZOOM,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
        });
        map.touchZoomRotate.disableRotation();
      } catch {
        fail();
        return;
      }
      const current = map;
      const syncRotationPolicy = () => {
        const allow = focusRef.current || current.getZoom() >= ROTATE_MIN_ZOOM;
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
      current.on('load', () => {
        loaded = true;
        const elements = new Map<string, HTMLElement>();
        for (const point of initialPoints.current) {
          const element = document.createElement('div');
          // Neo đáy để mũi nhọn pin đặt đúng tọa độ GPS, giải phóng khoảng dưới cho nhãn tên (OD-MAP-19)
          new Marker({ element, anchor: 'bottom' }).setLngLat([point.position.lng, point.position.lat]).addTo(current);
          elements.set(point.checkpointId, element);
        }
        setMarkerElements(elements);
        current.getSource<GeoJSONSource>(POINT_SOURCE)?.setData(labelData.current);
        mapRef.current = current;
        syncRotationPolicy();
        callbacks.current.onReady({
          resetNorth: () => current.resetNorth(),
          fitPark: () => {
            current.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
            current.fitBounds(PARK_VIEW_BOUNDS, { padding: OVERVIEW_PADDING, bearing: 0 });
          },
          flyTo: ({ lat, lng }) => current.flyTo({ center: [lng, lat], zoom: Math.max(current.getZoom(), FLY_ZOOM) }),
          flyToPoint: ({ lat, lng }) => {
            const height = current.getCanvasContainer().clientHeight || 600;
            // Dùng `offset` thay vì `padding` để không giữ padding đáy trên map instance khi thu về Toàn cảnh
            current.flyTo({
              center: [lng, lat],
              zoom: Math.max(current.getZoom(), POINT_FLY_ZOOM),
              offset: [0, -Math.round(height * 0.2)],
            });
          },
        });
      });
      current.on('error', () => {
        if (!loaded) fail();
      });
      current.on('zoomend', syncRotationPolicy);
      current.on('rotate', () => {
        const bearing = current.getBearing();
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
      // Xoay máy / đổi cỡ cửa sổ: tính lại khung giới hạn theo tỷ lệ mới
      current.on('resize', () => {
        const canvas = current.getCanvasContainer();
        current.setMaxBounds(overviewMaxBounds(canvas.clientWidth, canvas.clientHeight, OVERVIEW_MAX_PADDING));
      });
    }, fail);
    return () => {
      disposed = true;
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
