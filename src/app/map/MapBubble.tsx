// Bong bóng bản đồ (spec-Map US-MAP-01, FR-MAP-002…004, BR-MAP-05; specs/015-park-map tasks T023; research R-05, R-06).
// Nút nhẹ trong chunk trang đầu: không import maplibre-gl. Nằm trong một "vùng kéo" cố định giữa thanh app và tab bar;
// vị trí là tỷ lệ trong vùng (biến CSS `--fab-x`, `--fab-y`), không literal px. `position: fixed`, không chiếm chỗ
// trong layout (CLS = 0).
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { clampYRatio, readFabPosition, writeFabPosition, type FabPosition } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import styles from './MapBubble.module.css';

/** Không thao tác trong 3 s thì thu lấp ló (US-MAP-01.4). */
export const PEEK_DELAY_MS = 3000;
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
  const [peek, setPeek] = useState(false);
  const drag = useRef<DragState | null>(null);
  const suppressClick = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const schedulePeek = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPeek(true), PEEK_DELAY_MS);
  }, []);

  useEffect(() => {
    schedulePeek();
    return () => window.clearTimeout(timer.current);
  }, [schedulePeek]);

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
    setPeek(false);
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
    schedulePeek();
  }

  function onClick(event: MouseEvent<HTMLButtonElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    // Click do Enter/Space (detail = 0) mở thẳng: bàn phím không có trạng thái lấp ló (FR-MAP-004)
    if (event.detail === 0) {
      onOpen();
      return;
    }
    if (peek) {
      setPeek(false);
      schedulePeek();
      return;
    }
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
        data-side={position.side}
        data-peek={peek && !dragging ? 'true' : undefined}
        data-dragging={dragging ? 'true' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishDrag(event, false)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onClick={onClick}
      >
        <TintIcon name="map-bubble" className={styles.icon} />
        {badge && <span className={styles.badge} data-map-badge="" />}
      </button>
    </div>
  );
}
