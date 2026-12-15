// Bottom Sheet chi tiết điểm dừng ở đáy màn bản đồ (spec-Map v1.2 US-MAP-03.6, FR-MAP-008, OD-MAP-15; refactor R15):
// luôn hiện tên VI/EN, "Đã quét QR" / "Chưa quét" (không ghi "đã đến"), khoảng cách chim bay ước tính khi GPS bật;
// khi điểm có dữ liệu tĩnh trong `CHECKPOINT_DETAILS` hiện thêm phân loại, giờ mở cửa, chip hoạt động, carousel ảnh QR,
// đoạn mô tả song ngữ và lưới thông tin nhanh 2×2. Không có nút mở màn thuyết minh live M02.
import { useState, type UIEvent } from 'react';
import { getCheckpointDetail, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  /** Khoảng cách đã định dạng (formatApproxDistance); chỉ có khi GPS đang bật. */
  distance?: string | undefined;
  /** Nút đóng ở góc phải trên của sheet. */
  onClose?: (() => void) | undefined;
};

export function MapPointCard({ point, language, visited, distance, onClose }: Props) {
  const messages = mapMessages(language);
  const detail = getCheckpointDetail(point.checkpointId);
  const images = detail?.images;
  const [slideIndex, setSlideIndex] = useState(0);

  function onCarouselScroll(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (!el.clientWidth || !images?.length) return;
    const index = Math.min(images.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    setSlideIndex(index);
  }

  const factItems = detail?.facts
    ? [
        detail.facts.bestTime && { key: 'bestTime', icon: 'clock', label: messages.bestTime, value: detail.facts.bestTime[language] },
        detail.facts.difficulty && { key: 'difficulty', icon: 'hiker', label: messages.difficulty, value: detail.facts.difficulty[language] },
        detail.facts.ticket && { key: 'ticket', icon: 'document', label: messages.ticket, value: detail.facts.ticket[language] },
        detail.facts.facilities && { key: 'facilities', icon: 'home', label: messages.facilities, value: detail.facts.facilities[language] },
      ].filter((item): item is { key: string; icon: string; label: string; value: string } => Boolean(item))
    : [];

  return (
    <section
      className={detail ? `${styles.card} ${styles.sheet}` : styles.card}
      aria-live="polite"
      data-detailed={detail ? 'true' : undefined}
    >
      <div className={styles.sheetHeader}>
        <span className={styles.sheetHandle} aria-hidden="true" />
        <div className={styles.sheetTopRow}>
          <div className={styles.sheetMeta}>
            {detail?.category && <span className={styles.categoryPill}>{detail.category[language]}</span>}
            <p className={styles.cardStatus} data-visited={visited ? 'true' : undefined}>
              {visited && <TintIcon name="check" className={styles.cardStatusIcon} />}
              {visited ? messages.scanned : messages.notScanned}
            </p>
          </div>
          {onClose && (
            <button type="button" className={styles.sheetClose} aria-label={messages.closeCard} onClick={onClose}>
              <TintIcon name="close" className={styles.sheetCloseIcon} />
            </button>
          )}
        </div>
      </div>

      <div className={styles.sheetBody}>
        <h3 className={styles.cardTitle}>{point.name[language]}</h3>
        {(detail?.hours || distance) && (
          <p className={styles.cardSubline}>
            {detail?.hours && <span>{detail.hours[language]}</span>}
            {detail?.hours && distance && <span aria-hidden="true">·</span>}
            {distance && <span className={styles.cardDistance}>{messages.approxDistance(distance)}</span>}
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
