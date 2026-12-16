// Bong bóng bản đồ (spec-Map v1.2 US-MAP-01, FR-MAP-002…004, BR-MAP-05, OD-MAP-12; specs/015-park-map refactor R06).
// Nút nhẹ trong chunk trang đầu: không import maplibre-gl. Nằm trong một "vùng kéo" cố định giữa thanh app và tab bar;
// vị trí là tỷ lệ trong vùng (biến CSS `--fab-x`, `--fab-y`), không literal px. `position: fixed`, không chiếm chỗ
// trong layout (CLS = 0). Sau 3 s không tương tác tự mờ nhẹ tại chỗ (không núp nửa ra mép); chạm 1 lần mở bản đồ ngay.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import mapBubbleIconUrl from '../../../assets/icons/map-bubble-icon.png';
import { clampYRatio, readFabPosition, writeFabPosition, type FabPosition } from '../../shared/map/index';
import styles from './MapBubble.module.css';

/** Không thao tác trong 3 s thì mờ nhẹ tại chỗ (US-MAP-01.4, OD-MAP-12). */
export const PEEK_DELAY_MS = 3000;
/** Alias rõ nghĩa cho trạng thái nghỉ mờ tại chỗ. */
export const IDLE_DELAY_MS = PEEK_DELAY_MS;
/** Di chuyển tay quá ngưỡng (px màn hình) mới tính là kéo; dưới ngưỡng là chạm (US-MAP-01.5). */
export const DRAG_THRESHOLD = 8;

type Props = {
  label: string;
  /** Có điểm dừng mới được quét lần đầu mà chưa xem trên bản đồ (US-MAP-03.4). */
  badge: boolean;
  /** Focus vào bong bóng khi dựng (vừa đóng màn bản đồ). */
  autoFocus?: boolean;
  onOpen: () => void;
};

type DragState = { pointerId: number; startX: number; startY: number; moved: boolean };
type Point = { x: number; y: number };

const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

export function MapBubble({ label, badge, autoFocus = false, onOpen }: Props) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<FabPosition>(readFabPosition);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [idle, setIdle] = useState(false);
  const drag = useRef<DragState | null>(null);
  const suppressClick = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const scheduleIdle = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIdle(true), IDLE_DELAY_MS);
  }, []);

  useEffect(() => {
    scheduleIdle();
    return () => window.clearTimeout(timer.current);
  }, [scheduleIdle]);

  useEffect(() => {
    if (autoFocus) buttonRef.current?.focus();
  }, [autoFocus]);

  /** Tọa độ con trỏ → tỷ lệ vị trí của tâm bong bóng trong vùng kéo. */
  function pointAt(clientX: number, clientY: number): Point | null {
    const zone = zoneRef.current?.getBoundingClientRect();
    if (!zone) return null;
    const size = buttonRef.current?.getBoundingClientRect().width ?? 0;
    const freeWidth = Math.max(1, zone.width - size);
    const freeHeight = Math.max(1, zone.height - size);
    return {
      x: clamp01((clientX - zone.left - size / 2) / freeWidth),
      y: clampYRatio((clientY - zone.top - size / 2) / freeHeight),
    };
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
    window.clearTimeout(timer.current);
    setIdle(false);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Trình duyệt không hỗ trợ capture: vẫn kéo được khi tay còn trên nút.
    }
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.moved && Math.hypot(event.clientX - current.startX, event.clientY - current.startY) <= DRAG_THRESHOLD) return;
    current.moved = true;
    setIdle(false);
    const point = pointAt(event.clientX, event.clientY);
    if (point) setDragPoint(point);
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    if (current.moved) {
      suppressClick.current = true;
      const point = (cancelled ? null : pointAt(event.clientX, event.clientY)) ?? dragPoint;
      if (point) {
        const next: FabPosition = { side: point.x < 0.5 ? 'left' : 'right', yRatio: point.y };
        setPosition(next);
        writeFabPosition(next);
      }
      setDragPoint(null);
    }
    scheduleIdle();
  }

  function onClick(_event: MouseEvent<HTMLButtonElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    // Không còn núp nửa vào mép: chạm 1 lần mở thẳng bản đồ (OD-MAP-12)
    setIdle(false);
    onOpen();
  }

  const dragging = dragPoint !== null;
  const style = {
    '--fab-x': String(dragging ? dragPoint.x : position.side === 'left' ? 0 : 1),
    '--fab-y': String(dragging ? dragPoint.y : position.yRatio),
  } as CSSProperties;

  return (
    <div ref={zoneRef} className={styles.zone}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.bubble}
        style={style}
        aria-label={label}
        data-map-bubble=""
        data-side={position.side}
        data-idle={idle && !dragging ? 'true' : undefined}
        data-dragging={dragging ? 'true' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishDrag(event, false)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onClick={onClick}
      >
        <img src={mapBubbleIconUrl} alt="" aria-hidden="true" className={styles.icon} draggable={false} />
        {badge && <span className={styles.badge} data-map-badge="" />}
      </button>
    </div>
  );
}
