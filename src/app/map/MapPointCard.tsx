// Thẻ nhỏ ở đáy khi chạm một điểm dừng (spec-Map US-MAP-03.6, FR-MAP-008; specs/015-park-map tasks T039): tên VI/EN,
// "Đã quét QR" / "Chưa quét" (không ghi "đã đến"), khoảng cách chim bay ước tính khi GPS bật. Không có nút mở nội dung
// thuyết minh. Đóng bằng chạm nền bản đồ hoặc Esc (MapOverlay).
import type { MapLanguage, MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  /** Khoảng cách đã định dạng (formatApproxDistance); chỉ có khi GPS đang bật. */
  distance?: string | undefined;
};

export function MapPointCard({ point, language, visited, distance }: Props) {
  const messages = mapMessages(language);
  return (
    <section className={styles.card} aria-live="polite">
      <h3 className={styles.cardTitle}>{point.name[language]}</h3>
      <p className={styles.cardStatus} data-visited={visited ? 'true' : undefined}>
        {visited && <TintIcon name="check" className={styles.cardStatusIcon} />}
        {visited ? messages.scanned : messages.notScanned}
      </p>
      {distance && <p className={styles.cardDistance}>{messages.approxDistance(distance)}</p>}
    </section>
  );
}
