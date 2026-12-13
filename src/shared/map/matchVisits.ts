// Khớp lượt ghé `CheckpointVisit` của phiên đang chạy với danh sách tĩnh theo `checkpointId` (spec-Map BR-MAP-03,
// OD-MAP-10; specs/015-park-map tasks T014; research R-07). So khớp chính xác, không chuẩn hóa hay so tên.
import { PARK_CHECKPOINTS, type ParkCheckpoint } from './checkpoints';

export type VisitMatch = {
  /** Mã đã có lượt ghé, theo thứ tự danh sách tĩnh, không trùng. */
  visited: string[];
  /** Mã có lượt ghé nhưng không nằm trong danh sách tĩnh: không hiển thị. */
  unknown: string[];
};

export function matchVisitedPointIds(
  visitCheckpointIds: readonly string[],
  points: readonly ParkCheckpoint[] = PARK_CHECKPOINTS,
): VisitMatch {
  const visitIds = new Set(visitCheckpointIds);
  const knownIds = new Set(points.map((point) => point.checkpointId));
  return {
    visited: points.filter((point) => visitIds.has(point.checkpointId)).map((point) => point.checkpointId),
    unknown: [...visitIds].filter((id) => !knownIds.has(id)),
  };
}

const warned = new Set<string>();

/** Bản build thử cảnh báo mã lạ (danh sách tĩnh thiếu điểm) mỗi mã một lần; Production im lặng (BR-MAP-03). */
export function warnUnknownCheckpoints(unknown: readonly string[], isProduction: boolean = __IS_PRODUCTION_BUILD__): void {
  if (isProduction) return;
  for (const id of unknown) {
    if (warned.has(id)) continue;
    warned.add(id);
    console.warn(`[park-map] checkpointId "${id}" có lượt ghé nhưng không có trong danh sách tĩnh (spec-Map §5.3)`);
  }
}

/** Chỉ test dùng. */
export function resetUnknownWarningsForTest(): void {
  warned.clear();
}
