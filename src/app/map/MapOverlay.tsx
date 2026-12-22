// Màn bản đồ toàn màn hình (spec-Map US-MAP-02, FR-MAP-004…007; specs/015-park-map tasks T033). Nằm trong chunk lazy
// `map`. Lớp phủ modal render vào body, khóa phần còn lại của app (`inert`) và giữ nguyên màn bên dưới.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  detectGpsPlatform,
  hasSeenGpsPrompt,
  MAPPED_CHECKPOINTS,
  markGpsPromptSeen,
  type MapLanguage,
  type MappedParkCheckpoint,
} from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages, type MapMessages } from './i18n';
import { MapCanvas, type MapCanvasHandle, type MapMode } from './MapCanvas';
import { MapCheckpointBar } from './MapCheckpointBar';
import { MapGpsPrompt } from './MapGpsPrompt';
import { MapPointCard } from './MapPointCard';
import { MapPointMarker } from './MapPointMarker';
import { carouselImages, useCheckpointQrPhotos } from './useCheckpointQrPhotos';
import { useGpsWatch, type GpsState } from './useGpsWatch';
import styles from './MapOverlay.module.css';

const APP_ROOT = 'root';
const FOCUSABLE = 'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';
/** Lệch dưới nửa độ coi như đang hướng Bắc. */
const NORTH_TOLERANCE = 0.5;
/** Khớp --duration-dialog (250 ms) để thẻ trượt xuống hết rồi mới gỡ khỏi DOM. */
const SHEET_CLOSE_MS = 260;

function prefersStillMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset['motion'] === 'reduced') return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

/** Dòng trạng thái GPS (MSG-MAP-005…010, OD-MAP-25). */
function gpsStatusText(state: GpsState, messages: MapMessages, mapMode: MapMode): string {
  switch (state.status) {
    case 'off':
      return messages.locationOff;
    case 'locating':
      return messages.locating;
    case 'on':
      return mapMode === 'online' || state.inside ? messages.showingLocation : messages.outsidePark;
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
  const [mapMode, setMapMode] = useState<MapMode>('offline');
  const [bearing, setBearing] = useState(0);
  const [showPillLabels, setShowPillLabels] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [closingPoint, setClosingPoint] = useState<MappedParkCheckpoint | null>(null);
  const closeTimer = useRef<number | null>(null);
  const [promptOpen, setPromptOpen] = useState(() => !hasSeenGpsPrompt());
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const visited = new Set(visitedIds);
  const visitedCount = MAPPED_CHECKPOINTS.filter((point) => visited.has(point.checkpointId)).length;
  const pulsing = new Set(pulseIds);
  const isLatest = (checkpointId: string) => checkpointId === latestId && visited.has(checkpointId);
  const selected = MAPPED_CHECKPOINTS.find((point) => point.checkpointId === selectedId) ?? null;
  const photos = useCheckpointQrPhotos();
  const gps = useGpsWatch();
  const user = gps.state.status === 'on' ? { position: gps.state.position, accuracy: gps.state.accuracy } : null;
  // Bấm "Vị trí của tôi" hoặc đồng ý hộp thoại Mila: bay tới ở lần đo đầu tiên (OD-MAP-25, OD-MAP-26)
  const flyPending = useRef(false);

  useEffect(() => {
    if (!flyPending.current || gps.state.status !== 'on' || !handle) return;
    flyPending.current = false;
    if (mapMode === 'online' || gps.state.inside) handle.flyTo(gps.state.position);
  }, [gps.state, handle, mapMode]);

  // Có lỗi mới hoặc định vị thành công: cập nhật hiển thị thẻ thông báo gọn (OD-MAP-27)
  useEffect(() => {
    if (gps.state.status === 'error') setNoticeDismissed(false);
    if (gps.state.status === 'on') {
      setGuideOpen(false);
      if (mapMode === 'offline' && !gps.state.inside) setNoticeDismissed(false);
    }
  }, [gps.state.status, gps.state.status === 'error' ? gps.state.reason : '', gps.state.status === 'on' ? gps.state.inside : false, mapMode]);

  function cancelCloseSheet() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setClosingPoint(null);
  }

  function dismissSheet() {
    if (!selected) return;
    if (prefersStillMotion()) {
      cancelCloseSheet();
      setSelectedId(null);
      return;
    }
    const target = selected;
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setClosingPoint(target);
    setSelectedId(null);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setClosingPoint(null);
    }, SHEET_CLOSE_MS);
  }

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  function selectPoint(point: MappedParkCheckpoint) {
    // Dựng sheet ngay để đo phần bản đồ còn trống phía trên nó
    cancelCloseSheet();
    flushSync(() => setSelectedId(point.checkpointId));
    const top = (topStack.current?.offsetTop ?? 0) + (topStack.current?.offsetHeight ?? 0);
    const sheetHeight = stage.current?.querySelector<HTMLElement>('[data-point-card]:not([data-closing])')?.offsetHeight ?? 0;
    handle?.flyToPoint(point.position, { top, bottom: (stage.current?.clientHeight ?? 0) - sheetHeight });
  }

  function selectPointById(checkpointId: string) {
    const point = MAPPED_CHECKPOINTS.find((item) => item.checkpointId === checkpointId);
    if (point) selectPoint(point);
    else {
      cancelCloseSheet();
      setSelectedId(checkpointId);
    }
  }

  function selectAll() {
    dismissSheet();
    handle?.fitPark();
  }

  function acceptGpsPrompt() {
    markGpsPromptSeen();
    setPromptOpen(false);
    setNoticeDismissed(false);
    setGuideOpen(false);
    flyPending.current = true;
    gps.enable();
  }

  function declineGpsPrompt() {
    markGpsPromptSeen();
    setPromptOpen(false);
  }

  function retryGps() {
    setNoticeDismissed(false);
    setGuideOpen(false);
    flyPending.current = true;
    gps.retry();
  }

  function locate() {
    if (promptOpen) {
      markGpsPromptSeen();
      setPromptOpen(false);
    }
    setNoticeDismissed(false);
    if (gps.state.status === 'on') {
      // Online: bay thẳng tới vị trí hiện tại trên bản đồ Việt Nam; Offline ngoài Vườn: giữ khung Vườn (OD-MAP-25)
      if (mapMode === 'online' || gps.state.inside) handle?.flyTo(gps.state.position);
      return;
    }
    if (gps.state.status === 'error') {
      retryGps();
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

  const showGpsPrompt = !failed && promptOpen && gps.permission !== 'granted' && gps.state.status === 'off';
  const showGpsNotice =
    !noticeDismissed &&
    (gps.state.status === 'locating' ||
      gps.state.status === 'error' ||
      (gps.state.status === 'on' && mapMode === 'offline' && !gps.state.inside));
  const gpsPlatform = detectGpsPlatform();

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      // Esc đóng hộp thoại/hướng dẫn/thẻ điểm dừng trước, lần sau mới đóng bản đồ
      if (showGpsPrompt) declineGpsPrompt();
      else if (guideOpen) setGuideOpen(false);
      else if (selectedId) dismissSheet();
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
        <div className={styles.titleRow}>
          <TintIcon name="header-twin-leaf" className={styles.titleLeaf} />
          <h2 id={titleId} className={styles.title}>
            {messages.title}
          </h2>
        </div>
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
            onModeChange={setMapMode}
            onBearingChange={setBearing}
            onPillLabelsChange={setShowPillLabels}
            onBackgroundClick={dismissSheet}
            onError={() => setFailed(true)}
          />
        )}
        {!failed && (
          <div ref={topStack} className={styles.topStack}>
            <MapCheckpointBar
              points={MAPPED_CHECKPOINTS}
              language={language}
              selectedId={selectedId}
              visited={visited}
              onSelectAll={selectAll}
              onSelectPoint={selectPoint}
            />
            {showGpsNotice && (
              <div className={styles.gpsBar} role="status" data-gps={gps.state.status}>
                <TintIcon name="map-pin" className={styles.gpsIcon} />
                <span className={styles.gpsText}>
                  <span>{gpsStatusText(gps.state, messages, mapMode)}</span>
                  {gps.state.status === 'error' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button type="button" className={styles.gpsAction} onClick={retryGps}>
                        {messages.retry}
                      </button>
                      {gps.state.reason === 'denied' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button type="button" className={styles.gpsAction} aria-expanded={guideOpen} onClick={() => setGuideOpen((open) => !open)}>
                            {messages.howToEnable}
                          </button>
                        </>
                      )}
                    </>
                  )}
                </span>
                {gps.state.status !== 'locating' && (
                  <button
                    type="button"
                    className={styles.gpsDismiss}
                    aria-label={messages.dismissNotice}
                    onClick={() => {
                      setNoticeDismissed(true);
                      setGuideOpen(false);
                    }}
                  >
                    <TintIcon name="close" className={styles.gpsDismissIcon} />
                  </button>
                )}
              </div>
            )}
            {showGpsNotice && guideOpen && gps.state.status === 'error' && gps.state.reason === 'denied' && (
              <div className={styles.gpsGuide} data-gps-guide={gpsPlatform}>
                {gpsPlatform === 'ios-safari' ? (
                  messages.guideIosSteps.map((step) => (
                    <p key={step} className={styles.gpsGuideText}>
                      {step}
                    </p>
                  ))
                ) : (
                  <p className={styles.gpsGuideText}>
                    {gpsPlatform === 'in-app'
                      ? messages.guideInAppText
                      : gpsPlatform === 'android'
                        ? messages.guideAndroidText
                        : messages.guideOtherText}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {showGpsPrompt && <MapGpsPrompt messages={messages} onAccept={acceptGpsPrompt} onDecline={declineGpsPrompt} />}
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
            <button type="button" className={styles.control} data-gps-control={gps.state.status} aria-label={messages.myLocation} onClick={locate}>
              <TintIcon name="map-locate" className={styles.controlIcon} />
            </button>
            <button type="button" className={styles.control} aria-label={messages.overview} onClick={selectAll}>
              <TintIcon name="map-overview" className={styles.controlIcon} />
            </button>
          </div>
        )}
        {!failed && (selected ?? closingPoint) && (
          <MapPointCard
            key={(selected ?? closingPoint)!.checkpointId}
            point={(selected ?? closingPoint)!}
            language={language}
            visited={visited.has((selected ?? closingPoint)!.checkpointId)}
            latest={isLatest((selected ?? closingPoint)!.checkpointId)}
            qrImages={carouselImages(photos, (selected ?? closingPoint)!.checkpointId)}
            closing={!selected && Boolean(closingPoint)}
            onClose={dismissSheet}
          />
        )}
        <p className={styles.attribution}>{mapMode === 'online' ? '© OpenFreeMap · © OpenStreetMap' : '© OpenStreetMap'}</p>
      </div>
    </div>,
    document.body,
  );
}
