// Một điểm dừng trên bản đồ: chấm tròn icon lá, không số thứ tự (spec-Map US-MAP-03.1, 03.3, 03.4; specs/015-park-map
// tasks T038). Nhãn tên ngắn vẽ bằng lớp chữ `park-point-labels` của MapLibre (tự né va chạm), nên nút chỉ mang tên qua
// aria-label. Đã quét: đổi màu, dấu tích, quầng sáng. Điểm mới: sóng lan 2–3 nhịp rồi dừng (CSS, hữu hạn; tắt khi giảm
// chuyển động). Render vào phần tử marker của MapLibre qua portal.
import type { MouseEvent } from 'react';
import type { MapLanguage, MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapOverlay.module.css';

type Props = {
  point: MappedParkCheckpoint;
  language: MapLanguage;
  visited: boolean;
  pulse: boolean;
  selected: boolean;
  onSelect: (checkpointId: string) => void;
};

export function MapPointMarker({ point, language, visited, pulse, selected, onSelect }: Props) {
  const messages = mapMessages(language);
  const name = point.name[language];
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Không để MapLibre coi là chạm nền bản đồ (chạm nền đóng thẻ)
    event.stopPropagation();
    onSelect(point.checkpointId);
  };
  return (
    <button
      type="button"
      className={styles.point}
      aria-label={`${name}, ${visited ? messages.scanned : messages.notScanned}`}
      aria-pressed={selected}
      data-visited={visited ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      onClick={onClick}
    >
      {pulse && <span className={styles.pointPulse} data-pulse-ring="" />}
      <span className={styles.pointDot}>
        <TintIcon name={visited ? 'check' : 'leaf'} className={styles.pointIcon} />
      </span>
    </button>
  );
}
