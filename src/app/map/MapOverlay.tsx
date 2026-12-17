// Màn bản đồ toàn màn hình (spec-Map US-MAP-02, FR-MAP-004…007; specs/015-park-map tasks T033). Nằm trong chunk lazy
// `map`. Lớp phủ modal render vào body, khóa phần còn lại của app (`inert`) và giữ nguyên màn bên dưới.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { MAPPED_CHECKPOINTS, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages, type MapMessages } from './i18n';
import { MapCanvas, type MapCanvasHandle } from './MapCanvas';
import { MapCheckpointBar } from './MapCheckpointBar';
import { MapPointCard } from './MapPointCard';
import { MapPointMarker } from './MapPointMarker';
import { carouselImages, useCheckpointQrPhotos } from './useCheckpointQrPhotos';
import { useGpsWatch, type GpsState } from './useGpsWatch';
import styles from './MapOverlay.module.css';

const APP_ROOT = 'root';
const FOCUSABLE = 'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';
/** Lệch dưới nửa độ coi như đang hướng Bắc. */
const NORTH_TOLERANCE = 0.5;

/** Dòng trạng thái GPS (MSG-MAP-005…010). */
function gpsStatusText(state: GpsState, messages: MapMessages): string {
  switch (state.status) {
    case 'off':
      return messages.locationOff;
    case 'locating':
      return messages.locating;
    case 'on':
      return state.inside ? messages.showingLocation : messages.outsidePark;
    case 'error':
      return state.reason === 'denied' ? messages.permissionDenied : messages.locationUnavailable;
  }
}

type Props = {
  language: MapLanguage;
  onClose: () => void;
  /** Mã điểm dừng đã có lượt ghé trong phiên đang chạy (BR-MAP-03). */
  visitedIds: readonly string[];
  /** Điểm mới chưa xem: chạy sóng một lần khi mở (BR-MAP-04). */
  pulseIds: readonly string[];
  /** Điểm quét gần nhất; chỉ nổi bật khi điểm đang sáng (OD-MAP-23). */
  latestId?: string | undefined;
};

export function MapOverlay({ language, onClose, visitedIds, pulseIds, latestId }: Props) {
  const messages = mapMessages(language);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const topStack = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState<MapCanvasHandle | null>(null);
  const [bearing, setBearing] = useState(0);
  const [showPillLabels, setShowPillLabels] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visited = new Set(visitedIds);
  const visitedCount = MAPPED_CHECKPOINTS.filter((point) => visited.has(point.checkpointId)).length;
  const pulsing = new Set(pulseIds);
  const isLatest = (checkpointId: string) => checkpointId === latestId && visited.has(checkpointId);
  const selected = MAPPED_CHECKPOINTS.find((point) => point.checkpointId === selectedId) ?? null;
  const photos = useCheckpointQrPhotos();
  const gps = useGpsWatch();
  const user = gps.state.status === 'on' ? { position: gps.state.position, accuracy: gps.state.accuracy } : null;
  // Bấm "Vị trí của tôi" khi chưa có vị trí: bay tới ở lần đo đầu tiên nếu trong Vườn (US-MAP-04, OD-MAP-08)
  const flyPending = useRef(false);

  useEffect(() => {
    if (!flyPending.current || gps.state.status !== 'on' || !handle) return;
    flyPending.current = false;
    if (gps.state.inside) handle.flyTo(gps.state.position);
  }, [gps.state, handle]);

  function selectPoint(point: MappedParkCheckpoint) {
    // Dựng sheet ngay để đo phần bản đồ còn trống phía trên nó
    flushSync(() => setSelectedId(point.checkpointId));
    const top = (topStack.current?.offsetTop ?? 0) + (topStack.current?.offsetHeight ?? 0);
    const sheetHeight = stage.current?.querySelector<HTMLElement>('[data-point-card]')?.offsetHeight ?? 0;
    handle?.flyToPoint(point.position, { top, bottom: (stage.current?.clientHeight ?? 0) - sheetHeight });
  }

  function selectPointById(checkpointId: string) {
    const point = MAPPED_CHECKPOINTS.find((item) => item.checkpointId === checkpointId);
    if (point) selectPoint(point);
    else setSelectedId(checkpointId);
  }

  function selectAll() {
    setSelectedId(null);
    handle?.fitPark();
  }

  function locate() {
    if (gps.state.status === 'on') {
      // Ngoài Vườn: giữ khung Vườn, dòng trạng thái báo ngoài khu vực
      if (gps.state.inside) handle?.flyTo(gps.state.position);
      return;
    }
    flyPending.current = true;
    gps.enable();
  }

  useEffect(() => {
    const root = document.getElementById(APP_ROOT);
    root?.setAttribute('inert', '');
    closeButton.current?.focus();
    return () => root?.removeAttribute('inert');
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      // Esc đóng thẻ điểm dừng trước, lần sau mới đóng bản đồ
      if (selectedId) setSelectedId(null);
      else onClose();
      return;
    }
    if (event.key !== 'Tab' || !dialog.current) return;
    const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const rotated = Math.abs(bearing) >= NORTH_TOLERANCE;

  return createPortal(
    <div ref={dialog} className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
      <header className={styles.bar}>
        <h2 id={titleId} className={styles.title}>
          {messages.title}
        </h2>
        <button ref={closeButton} type="button" className={styles.close} aria-label={messages.closeMap} onClick={onClose}>
          <TintIcon name="close" className={styles.closeIcon} />
        </button>
      </header>
      <div ref={stage} className={styles.stage} data-card={selected ? 'true' : undefined}>
        {failed ? (
          <p className={styles.error} role="alert">
            {messages.mapUnavailable}
          </p>
        ) : (
          <MapCanvas
            points={MAPPED_CHECKPOINTS}
            language={language}
            focusActive={selected !== null}
            user={user}
            renderPoint={(point) => (
              <MapPointMarker
                point={point}
                language={language}
                visited={visited.has(point.checkpointId)}
                latest={isLatest(point.checkpointId)}
                pulse={pulsing.has(point.checkpointId)}
                selected={point.checkpointId === selectedId}
                showLabel={showPillLabels}
                photoUrl={photos.pins.get(point.checkpointId)}
                photoLoading={photos.loading}
                onSelect={selectPointById}
              />
            )}
            onReady={setHandle}
            onBearingChange={setBearing}
            onPillLabelsChange={setShowPillLabels}
            onBackgroundClick={() => setSelectedId(null)}
            onError={() => setFailed(true)}
          />
        )}
        {!failed && (
          <div ref={topStack} className={styles.topStack}>
            <div className={styles.gpsBar} role="status" data-gps={gps.state.status}>
              <TintIcon name="map-pin" className={styles.gpsIcon} />
              <span className={styles.gpsText}>
                <span>{gpsStatusText(gps.state, messages)}</span>
                {gps.state.status === 'off' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button type="button" className={styles.gpsTurnOn} onClick={gps.enable}>
                      {messages.turnOnLocation}
                    </button>
                  </>
                )}
              </span>
            </div>
            <MapCheckpointBar
              points={MAPPED_CHECKPOINTS}
              language={language}
              selectedId={selectedId}
              visited={visited}
              onSelectAll={selectAll}
              onSelectPoint={selectPoint}
            />
          </div>
        )}
        {!failed && visitedCount > 0 && (
          <span className={styles.progressPill} aria-label={messages.discoveredProgress(visitedCount, MAPPED_CHECKPOINTS.length)}>
            <TintIcon name="star" className={styles.progressIcon} />
            <span aria-hidden="true">
              {visitedCount}/{MAPPED_CHECKPOINTS.length}
            </span>
          </span>
        )}
        {!failed && handle && (
          <div className={styles.controls}>
            {rotated && (
              <button type="button" className={styles.control} aria-label={messages.resetNorth} onClick={handle.resetNorth}>
                <TintIcon name="compass" className={styles.controlIcon} />
              </button>
            )}
            <button type="button" className={styles.control} aria-label={messages.myLocation} onClick={locate}>
              <TintIcon name="map-locate" className={styles.controlIcon} />
            </button>
            <button type="button" className={styles.control} aria-label={messages.overview} onClick={selectAll}>
              <TintIcon name="map-overview" className={styles.controlIcon} />
            </button>
          </div>
        )}
        {!failed && selected && (
          <MapPointCard
            key={selected.checkpointId}
            point={selected}
            language={language}
            visited={visited.has(selected.checkpointId)}
            latest={isLatest(selected.checkpointId)}
            qrImages={carouselImages(photos, selected.checkpointId)}
            onClose={() => setSelectedId(null)}
          />
        )}
        <p className={styles.attribution}>© OpenStreetMap</p>
      </div>
    </div>,
    document.body,
  );
}
