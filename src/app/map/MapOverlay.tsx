// Màn bản đồ toàn màn hình (spec-Map US-MAP-02, FR-MAP-004…007; specs/015-park-map tasks T033). Nằm trong chunk lazy
// `map`. Lớp phủ modal render vào body, khóa phần còn lại của app (`inert`) và giữ nguyên màn bên dưới.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { MAPPED_CHECKPOINTS, type MapLanguage } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import { MapCanvas, type MapCanvasHandle } from './MapCanvas';
import { MapPointCard } from './MapPointCard';
import { MapPointMarker } from './MapPointMarker';
import styles from './MapOverlay.module.css';

const APP_ROOT = 'root';
const FOCUSABLE = 'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';
/** Lệch dưới nửa độ coi như đang hướng Bắc. */
const NORTH_TOLERANCE = 0.5;

type Props = {
  language: MapLanguage;
  onClose: () => void;
  /** Mã điểm dừng đã có lượt ghé trong phiên đang chạy (BR-MAP-03). */
  visitedIds: readonly string[];
  /** Điểm mới chưa xem: chạy sóng một lần khi mở (BR-MAP-04). */
  pulseIds: readonly string[];
};

export function MapOverlay({ language, onClose, visitedIds, pulseIds }: Props) {
  const messages = mapMessages(language);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [handle, setHandle] = useState<MapCanvasHandle | null>(null);
  const [bearing, setBearing] = useState(0);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visited = new Set(visitedIds);
  const pulsing = new Set(pulseIds);
  const selected = MAPPED_CHECKPOINTS.find((point) => point.checkpointId === selectedId) ?? null;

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
      <div className={styles.stage} data-card={selected ? 'true' : undefined}>
        {failed ? (
          <p className={styles.error} role="alert">
            {messages.mapUnavailable}
          </p>
        ) : (
          <MapCanvas
            points={MAPPED_CHECKPOINTS}
            language={language}
            renderPoint={(point) => (
              <MapPointMarker
                point={point}
                language={language}
                visited={visited.has(point.checkpointId)}
                pulse={pulsing.has(point.checkpointId)}
                selected={point.checkpointId === selectedId}
                onSelect={setSelectedId}
              />
            )}
            onReady={setHandle}
            onBearingChange={setBearing}
            onBackgroundClick={() => setSelectedId(null)}
            onError={() => setFailed(true)}
          />
        )}
        {!failed && handle && (
          <div className={styles.controls}>
            {rotated && (
              <button type="button" className={styles.control} aria-label={messages.resetNorth} onClick={handle.resetNorth}>
                <TintIcon name="compass" className={styles.controlIcon} />
              </button>
            )}
            <button type="button" className={styles.control} aria-label={messages.overview} onClick={handle.fitPark}>
              <TintIcon name="map-overview" className={styles.controlIcon} />
            </button>
          </div>
        )}
        {!failed && selected && <MapPointCard point={selected} language={language} visited={visited.has(selected.checkpointId)} />}
        <p className={styles.attribution}>© OpenStreetMap</p>
      </div>
    </div>,
    document.body,
  );
}
