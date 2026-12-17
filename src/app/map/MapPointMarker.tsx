// Một điểm dừng trên bản đồ: pin ảnh đại diện neo đáy (`anchor: 'bottom'`). Đang tải ảnh: cùng khung pin, nền chờ; điểm
// không có ảnh: cùng khung pin với icon ảnh (spec-Map v1.4 US-MAP-03.1/03.3/03.4, OD-MAP-17, OD-MAP-19, OD-MAP-20). Đã quét: huy hiệu gamification viền vàng–xanh + sao/tích
// + hào quang; điểm mới: sóng kép + 6 tia sáng bung tỏa + nảy lò xo (1 lần, tắt khi giảm chuyển động). Nhãn pill nổi
// bật hiện tách hẳn dưới mũi nhọn pin khi phóng gần hoặc chọn điểm.
import type { MouseEvent } from 'react';
import { getCheckpointDetail, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

const SPARKLE_RAYS = [0, 1, 2, 3, 4, 5] as const;

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  /** Điểm quét gần nhất: màu riêng và chú thích trên pin (OD-MAP-23). */
  latest?: boolean | undefined;
  pulse: boolean;
  selected: boolean;
  /** Hiện thẻ pill tên nổi bật dưới mũi nhọn pin (khi zoom >= 12.8). */
  showLabel?: boolean | undefined;
  /** Ảnh đại diện lấy từ QR của điểm dừng (ưu tiên ảnh tĩnh, sau đó ảnh QR đã lưu hoặc đọc từ nguồn công khai). */
  photoUrl?: string | undefined;
  /** Còn đang tìm ảnh: hiện khung chờ thay cho icon. */
  photoLoading?: boolean | undefined;
  onSelect: (checkpointId: string) => void;
};

export function MapPointMarker({ point, language, visited, latest, pulse, selected, showLabel, photoUrl, photoLoading, onSelect }: Props) {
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
      className={styles.point}
      aria-label={`${name}, ${visited ? messages.scanned : messages.notScanned}${latest ? `, ${messages.latestScanFull}` : ''}`}
      aria-pressed={selected}
      data-visited={visited ? 'true' : undefined}
      data-latest={latest ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      data-pulse={pulse ? 'true' : undefined}
      onClick={onClick}
    >
      {latest && (
        <>
          <span className={styles.latestHalo} aria-hidden="true" />
          <span className={styles.latestTag} aria-hidden="true">
            {messages.latestScan}
          </span>
        </>
      )}
      {pulse && (
        <>
          <span className={styles.pointPulse} data-pulse-ring="" />
          <span className={styles.pointPulseOuter} aria-hidden="true" />
          <span className={styles.pointSparkles} aria-hidden="true">
            {SPARKLE_RAYS.map((ray) => (
              <span key={ray} className={styles.sparkleDot} data-ray={ray} />
            ))}
          </span>
        </>
      )}
      <span className={styles.pinFrame} data-photo={thumbnail ? 'ready' : photoLoading ? 'loading' : 'none'}>
        {thumbnail ? (
          <img src={thumbnail} alt="" aria-hidden="true" className={styles.pinImage} decoding="async" />
        ) : (
          <span className={styles.pinPlaceholder} aria-hidden="true">
            {!photoLoading && <TintIcon name="image" className={styles.pinPlaceholderIcon} />}
          </span>
        )}
        {visited && (
          <span className={styles.pinVisitedBadge} aria-hidden="true">
            <TintIcon name="star" className={styles.pinVisitedIcon} />
          </span>
        )}
      </span>
      {(showLabel || selected) && (
        <span className={styles.pinLabel} aria-hidden="true">
          {name}
        </span>
      )}
    </button>
  );
}
