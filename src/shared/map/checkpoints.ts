// Danh sách tĩnh 17 điểm dừng của 7 tuyến đang hoạt động (spec-Map §5.3, OD-MAP-04, OD-MAP-11; specs/015-park-map
// tasks T018). Nguồn duy nhất là bảng §5.3 — checkpoints.test.ts so từng dòng. Khóa khớp lượt ghé là `checkpointId`
// (BR-MAP-03, OD-MAP-10); tên VI/EN chỉ làm nhãn. Điểm chưa có tọa độ (`position: null`) không vẽ trên bản đồ.
import { z } from 'zod';

export const parkCheckpointSchema = z.strictObject({
  checkpointId: z.string().min(1),
  name: z.strictObject({ vi: z.string().min(1), en: z.string().min(1) }),
  position: z.strictObject({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullable(),
});

export type ParkCheckpoint = z.infer<typeof parkCheckpointSchema>;
export type MappedParkCheckpoint = ParkCheckpoint & { position: NonNullable<ParkCheckpoint['position']> };

const point = (checkpointId: string, vi: string, en: string, lat: number | null, lng: number | null): ParkCheckpoint => ({
  checkpointId,
  name: { vi, en },
  position: lat === null || lng === null ? null : { lat, lng },
});

export const PARK_CHECKPOINTS: readonly ParkCheckpoint[] = z.array(parkCheckpointSchema).parse([
  point('e2a5e66b-86d5-4279-b3f5-5d86b68675e5', 'Bản Khanh (bản Mường)', 'Khanh Village (Muong ethnic village)', 20.38673, 105.5196),
  point('cd7d93a0-13fa-49f4-98af-8429a5035860', 'Bảo tàng Cúc Phương', 'Cuc Phuong Museum', 20.24272, 105.71715),
  point('76239a4b-bd7d-4669-8c40-636b7a638a84', 'Cây Chò ngàn năm', 'Thousand-Year-Old Cho Tree', 20.36021, 105.5987),
  point('ae9196c7-003e-4d88-8ab2-cad36809c2d1', 'Cây Sấu cổ thụ', 'Ancient Sau Tree', 20.34929, 105.59141),
  point('0fd52f1d-a3af-4523-a82a-f539ba3101b6', 'Chương trình Bảo tồn Thú ăn thịt và Tê tê', 'Carnivore and Pangolin Conservation Program', 20.2451, 105.716),
  point('59f3eb65-780e-4b98-badb-79be181010f6', 'Dấu tích cây chò cổ thụ', 'Remnants of the ancient cho tree', null, null),
  point('1fa78d40-12af-4d3b-b828-d458a68e4e53', 'Đỉnh Mây Bạc', 'May Bac Peak', 20.35744, 105.60444),
  point('9e7d1a73-50a9-4fc9-9125-880c7700a29c', 'Động Người Xưa', 'Prehistoric Man Cave', 20.29362, 105.66837),
  point('9730cf4a-66e3-461c-b42d-832e640b3ea5', 'Động Sơn Cung', 'Son Cung Cave', 20.35856, 105.60179),
  point('b0519e7e-a67d-4761-bc25-7f33f588d2f6', 'Khu hồ Mạc', 'Mac Lake Area', 20.25769, 105.70825),
  point('c6927bf4-9d1e-4de3-9317-19c91d6a7cd6', 'Rừng nguyên sinh cây Đăng', 'Dang Tree Primary Forest', 20.31678, 105.64055),
  point('cd2dae13-c95c-491a-8a14-64542f0cbb9e', 'Trung tâm Bảo tồn Rùa', 'Turtle Conservation Program', 20.24709, 105.71595),
  point('6f7d9bf1-6e4f-470e-b252-888a9eac7988', 'Trung tâm Bống', 'Bong Forest Center', 20.3483, 105.59779),
  point('30c8454b-7365-4425-bbfc-c18d6c1fcbd8', 'Trung tâm Cứu hộ Linh trưởng nguy cấp', 'Endangered Primate Rescue Center', 20.24608, 105.7155),
  point('ff11b1a1-438f-4d37-9f80-4ced49f3ac08', 'Trung tâm du khách', 'Visitor Center', 20.25001, 105.71515),
  point('b5fb125f-1ab9-4905-925e-c99572257612', 'Vách đá hóa thạch', 'Fossil Cliff', null, null),
  point('813d1776-00d6-4fb6-9b68-cff07fa98ccb', 'Vườn thực vật', 'Botanical Garden', 20.34838, 105.59805),
]);

/** Điểm vẽ được trên bản đồ (OD-MAP-11). */
export const MAPPED_CHECKPOINTS: readonly MappedParkCheckpoint[] = PARK_CHECKPOINTS.filter(
  (checkpoint): checkpoint is MappedParkCheckpoint => checkpoint.position !== null,
);
