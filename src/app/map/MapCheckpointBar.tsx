// Thanh cuộn ngang chọn nhanh điểm dừng ở đầu màn bản đồ (spec-Map v1.2 US-MAP-02.5, OD-MAP-14; refactor-plan R10).
// Chip đầu là "Tất cả" / "All" (thu về Toàn cảnh + đóng sheet); theo sau là 3 điểm mẫu rồi các điểm còn lại có tọa độ.
import { FEATURED_CHECKPOINT_IDS, type MapLanguage, type MappedParkCheckpoint } from '../../shared/map/index';
import { TintIcon } from '../../shared/ui/Icon';
import { mapMessages } from './i18n';
import styles from './MapCheckpointBar.module.css';

type Props = {
  points: readonly MappedParkCheckpoint[];
  language: MapLanguage;
  selectedId: string | null;
  visited: ReadonlySet<string>;
  onSelectAll: () => void;
  onSelectPoint: (point: MappedParkCheckpoint) => void;
};

/** Sắp xếp ưu tiên 3 điểm mẫu lên đầu dãy, giữ nguyên thứ tự gốc cho các điểm còn lại. */
export function orderCheckpointChips(points: readonly MappedParkCheckpoint[]): MappedParkCheckpoint[] {
  const rank = new Map(FEATURED_CHECKPOINT_IDS.map((id, index) => [id, index]));
  return [...points].sort((a, b) => {
    const ra = rank.get(a.checkpointId);
    const rb = rank.get(b.checkpointId);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });
}

export function MapCheckpointBar({ points, language, selectedId, visited, onSelectAll, onSelectPoint }: Props) {
  const messages = mapMessages(language);
  const ordered = orderCheckpointChips(points);

  return (
    <nav className={styles.bar} aria-label={messages.checkpointsNav}>
      <button
        type="button"
        className={styles.chip}
        aria-pressed={selectedId === null}
        data-active={selectedId === null ? 'true' : undefined}
        onClick={onSelectAll}
      >
        {messages.allCheckpoints}
      </button>
      {ordered.map((point) => {
        const active = point.checkpointId === selectedId;
        const isVisited = visited.has(point.checkpointId);
        return (
          <button
            key={point.checkpointId}
            type="button"
            className={styles.chip}
            aria-pressed={active}
            data-active={active ? 'true' : undefined}
            data-visited={isVisited ? 'true' : undefined}
            onClick={() => onSelectPoint(point)}
          >
            {isVisited && <TintIcon name="star" className={styles.chipVisitedIcon} />}
            {point.name[language]}
          </button>
        );
      })}
    </nav>
  );
}
