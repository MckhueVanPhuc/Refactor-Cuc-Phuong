// Bottom Sheet chi tiết điểm dừng ở đáy màn bản đồ (spec-Map v1.2 US-MAP-03.6, FR-MAP-008, OD-MAP-15; refactor R15):
// - Vuốt xuống ở phần đầu sheet (hoặc khi nội dung đang ở đỉnh cuộn) để đóng giống Google Maps; không dùng dấu X.
// - Luôn hiện tên VI/EN, trạng thái "Đã quét QR" khi đã quét (ẩn khi chưa quét), khoảng cách GPS nếu bật.
// - Hiển thị ảnh carousel từ ảnh QR của điểm dừng (ưu tiên ảnh tĩnh nếu có, sau đó ảnh QR đọc từ nguồn công khai),
//   nhãn phân loại, giờ mở cửa, 1 hàng chip hoạt động, mô tả song ngữ và lưới thông tin nhanh 2×2.
import { useRef, useState, type CSSProperties, type PointerEvent, type UIEvent } from 'react';
import { getCheckpointDetail, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

/** Kéo xuống vượt ngưỡng (px màn hình) hoặc 22% chiều cao sheet thì đóng sheet. */
export const SHEET_CLOSE_THRESHOLD = 72;
const SHEET_CLOSE_RATIO = 0.22;

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  /** Điểm quét gần nhất (OD-MAP-23). */
  latest?: boolean | undefined;
  /** Ảnh thực tế từ các QR của điểm dừng (đọc từ nguồn công khai khi online). */
  qrImages?: readonly string[] | undefined;
  /** Đang chạy hiệu ứng trượt xuống đóng thẻ (bấm ra ngoài / Esc / Tất cả / vuốt). */
  closing?: boolean | undefined;
  /** Đóng sheet khi vuốt xuống. */
  onClose?: (() => void) | undefined;
};

type DragState = { pointerId: number; startY: number; sheetHeight: number; active: boolean };

export function MapPointCard({ point, language, visited, latest, qrImages, closing, onClose }: Props) {
  const messages = mapMessages(language);
  const detail = getCheckpointDetail(point.checkpointId);
  const images = detail?.images && detail.images.length > 0 ? detail.images : qrImages;
  const [slideIndex, setSlideIndex] = useState(0);
  const [dragRatio, setDragRatio] = useState(0);
  const [dragging, setDragging] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);

  function onCarouselScroll(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (!el.clientWidth || !images?.length) return;
    const index = Math.min(images.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    setSlideIndex(index);
  }

  function startSwipe(event: PointerEvent<HTMLElement>, allowFromBody: boolean) {
    if (!onClose) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (allowFromBody && (bodyRef.current?.scrollTop ?? 0) > 0) return;
    const sheetHeight = sheetRef.current?.getBoundingClientRect().height || 360;
    drag.current = { pointerId: event.pointerId, startY: event.clientY, sheetHeight, active: !allowFromBody };
    if (!allowFromBody) {
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Trình duyệt không hỗ trợ capture
      }
    }
  }

  function moveSwipe(event: PointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const deltaY = event.clientY - current.startY;
    if (!current.active) {
      if (deltaY <= 8) return;
      if ((bodyRef.current?.scrollTop ?? 0) > 0) {
        drag.current = null;
        return;
      }
      current.active = true;
      setDragging(true);
    }
    setDragRatio(Math.min(1, Math.max(0, deltaY / current.sheetHeight)));
  }

  function endSwipe(event: PointerEvent<HTMLElement>, cancelled: boolean) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (!cancelled && current.active) {
      const deltaY = event.clientY - current.startY;
      const ratio = deltaY / current.sheetHeight;
      if (deltaY >= SHEET_CLOSE_THRESHOLD || ratio >= SHEET_CLOSE_RATIO) {
        setDragRatio(0);
        onClose?.();
        return;
      }
    }
    setDragRatio(0);
  }

  const factItems = detail?.facts
    ? [
        detail.facts.bestTime && { key: 'bestTime', icon: 'clock', label: messages.bestTime, value: detail.facts.bestTime[language] },
        detail.facts.difficulty && { key: 'difficulty', icon: 'hiker', label: messages.difficulty, value: detail.facts.difficulty[language] },
        detail.facts.ticket && { key: 'ticket', icon: 'document', label: messages.ticket, value: detail.facts.ticket[language] },
        detail.facts.facilities && { key: 'facilities', icon: 'home', label: messages.facilities, value: detail.facts.facilities[language] },
      ].filter((item): item is { key: string; icon: string; label: string; value: string } => Boolean(item))
    : [];

  const sheetStyle = { '--sheet-drag': String(dragRatio) } as CSSProperties;

  return (
    <section
      ref={sheetRef}
      className={detail ? `${styles.card} ${styles.sheet}` : styles.card}
      style={sheetStyle}
      aria-live={closing ? undefined : 'polite'}
      aria-hidden={closing ? 'true' : undefined}
      data-point-card=""
      data-detailed={detail ? 'true' : undefined}
      data-dragging={dragging ? 'true' : undefined}
      data-closing={closing ? 'true' : undefined}
    >
      <div
        className={styles.sheetHeader}
        data-sheet-handle=""
        onPointerDown={(event) => startSwipe(event, false)}
        onPointerMove={moveSwipe}
        onPointerUp={(event) => endSwipe(event, false)}
        onPointerCancel={(event) => endSwipe(event, true)}
      >
        <span className={styles.sheetHandle} aria-hidden="true" />
        {(detail?.category || visited) && (
          <div className={styles.sheetTopRow}>
            <div className={styles.sheetMeta}>
              {detail?.category && <span className={styles.categoryPill}>{detail.category[language]}</span>}
              {visited && (
                <p className={styles.cardStatus} data-visited="true" data-latest={latest ? 'true' : undefined}>
                  <TintIcon name="star" className={styles.cardStatusIcon} />
                  {latest ? messages.latestScanFull : messages.scanned}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        ref={bodyRef}
        className={styles.sheetBody}
        onPointerDown={(event) => startSwipe(event, true)}
        onPointerMove={moveSwipe}
        onPointerUp={(event) => endSwipe(event, false)}
        onPointerCancel={(event) => endSwipe(event, true)}
      >
        <h3 className={styles.cardTitle}>{point.name[language]}</h3>
        {detail?.hours && (
          <p className={styles.cardSubline}>
            <span>{detail.hours[language]}</span>
          </p>
        )}

        {detail?.tags && detail.tags.length > 0 && (
          <ul className={styles.tagList}>
            {detail.tags.map((tag) => (
              <li key={tag.vi} className={styles.tag}>
                {tag[language]}
              </li>
            ))}
          </ul>
        )}

        {images && images.length > 0 && (
          <div className={styles.carouselWrap}>
            <div className={styles.carousel} onScroll={onCarouselScroll}>
              {images.map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt={`${point.name[language]} ${index + 1}`}
                  className={styles.carouselImg}
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
            <span className={styles.carouselCounter} aria-hidden="true">
              {slideIndex + 1}/{images.length}
            </span>
          </div>
        )}

        {detail?.paragraphs && (
          <div className={styles.description}>
            {detail.paragraphs.map((paragraph, index) => (
              <p key={index} className={styles.paragraph}>
                {paragraph[language]}
              </p>
            ))}
          </div>
        )}

        {factItems.length > 0 && (
          <dl className={styles.factsGrid}>
            {factItems.map((fact) => (
              <div key={fact.key} className={styles.factItem}>
                <TintIcon name={fact.icon} className={styles.factIcon} />
                <div className={styles.factText}>
                  <dt className={styles.factLabel}>{fact.label}</dt>
                  <dd className={styles.factValue}>{fact.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
