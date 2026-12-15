// Một điểm dừng trên bản đồ: pin ảnh đại diện khi điểm có ảnh QR gắn tĩnh, fallback về chấm tròn icon lá (spec-Map
// v1.2 US-MAP-03.1, 03.3, 03.4, OD-MAP-15; specs/015-park-map refactor R14). Nhãn tên ngắn vẽ bằng lớp chữ
// `park-point-labels` của MapLibre (tự né va chạm), nên nút chỉ mang tên qua aria-label. Đã quét: đổi màu, dấu tích,
// quầng sáng. Điểm mới: sóng lan 2–3 nhịp rồi dừng (CSS, hữu hạn; tắt khi giảm chuyển động).
import type { MouseEvent } from 'react';
import { getCheckpointDetail, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  pulse: boolean;
  selected: boolean;
  /** Ảnh đại diện lấy từ QR của điểm dừng (ưu tiên ảnh tĩnh, sau đó ảnh QR đọc từ nguồn công khai). */
  photoUrl?: string | undefined;
  onSelect: (checkpointId: string) => void;
};

export function MapPointMarker({ point, language, visited, pulse, selected, photoUrl, onSelect }: Props) {
  const messages = mapMessages(language);
  const name = point.name[language];
  const detail = getCheckpointDetail(point.checkpointId);
  const thumbnail = detail?.thumbnail ?? photoUrl;
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Không để MapLibre coi là chạm nền bản đồ (chạm nền đóng thẻ)
    event.stopPropagation();
    onSelect(point.checkpointId);
  };
  return (
    <button
      type="button"
      className={thumbnail ? `${styles.point} ${styles.pointPhoto}` : styles.point}
      aria-label={`${name}, ${visited ? messages.scanned : messages.notScanned}`}
      aria-pressed={selected}
      data-visited={visited ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      onClick={onClick}
    >
      {pulse && <span className={styles.pointPulse} data-pulse-ring="" />}
      {thumbnail ? (
        <span className={styles.pinFrame}>
          <img src={thumbnail} alt="" aria-hidden="true" className={styles.pinImage} loading="lazy" decoding="async" />
          {visited && (
            <span className={styles.pinVisitedBadge} aria-hidden="true">
              <TintIcon name="check" className={styles.pinVisitedIcon} />
            </span>
          )}
        </span>
      ) : (
        <span className={styles.pointDot}>
          <TintIcon name={visited ? 'check' : 'leaf'} className={styles.pointIcon} />
        </span>
      )}
    </button>
  );
}
