// Nội dung giới thiệu tĩnh song ngữ VI/EN và đường dẫn ảnh QR cho từng điểm dừng trên Park Map (spec-Map v1.2
// US-MAP-03.6, OD-MAP-15; specs/015-park-map/refactor-plan.md §4.2, R11–R12).
// Không sửa DB/M03: mọi dữ liệu đặt tại đây và hiển thị theo ngôn ngữ hiện hành của du khách.
// Thành viên mở rộng 12 điểm dừng còn lại chỉ cần sao chép 1 khối mẫu bên dưới, đổi key thành `checkpointId` từ
// `refactor-plan.md` §3.2 và thêm ảnh `.webp` vào `assets/map/checkpoints/<slug>/`.
import { z } from 'zod';

const nonEmptyText = z.string().trim().min(1);

export const bilingualTextSchema = z.strictObject({
  vi: nonEmptyText,
  en: nonEmptyText,
});

export type BilingualText = z.infer<typeof bilingualTextSchema>;

const mapAssetPathSchema = z.string().regex(/^\/assets\/map\/checkpoints\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/);

export const checkpointDetailSchema = z.strictObject({
  /** Nhãn phân loại ngắn ở đầu Bottom Sheet. */
  category: bilingualTextSchema.optional(),
  /** Giờ mở cửa / ghi chú ngắn ngay dưới tên điểm dừng. */
  hours: bilingualTextSchema.optional(),
  /** Tối đa 4 chip hoạt động / đặc trưng ngắn. */
  tags: z.array(bilingualTextSchema).min(1).max(4).optional(),
  /** Ảnh đại diện vuông (80×80 WebP) cho marker pin trên bản đồ; chưa có thì fallback về icon lá. */
  thumbnail: mapAssetPathSchema.optional(),
  /** Danh sách ảnh carousel (rộng 640px WebP, lấy từ ảnh các QR của điểm dừng). */
  images: z.array(mapAssetPathSchema).min(1).max(6).optional(),
  /** Các đoạn mô tả chi tiết (1–3 đoạn). */
  paragraphs: z.array(bilingualTextSchema).min(1).max(4),
  /** Lưới thông tin nhanh 2×2 (trường nào không có thì bỏ qua, UI tự ẩn). */
  facts: z
    .strictObject({
      bestTime: bilingualTextSchema.optional(),
      difficulty: bilingualTextSchema.optional(),
      ticket: bilingualTextSchema.optional(),
      facilities: bilingualTextSchema.optional(),
    })
    .optional(),
});

export type CheckpointDetail = z.infer<typeof checkpointDetailSchema>;

/** 3 điểm mẫu ưu tiên đưa lên đầu thanh cuộn ngang (refactor-plan.md §2 mục 3, §3.1). */
export const FEATURED_CHECKPOINT_IDS: readonly string[] = [
  'b0519e7e-a67d-4761-bc25-7f33f588d2f6', // Khu hồ Mạc
  '9e7d1a73-50a9-4fc9-9125-880c7700a29c', // Động Người Xưa
  'c6927bf4-9d1e-4de3-9317-19c91d6a7cd6', // Rừng nguyên sinh cây Đăng
];

export const CHECKPOINT_DETAILS: Readonly<Record<string, CheckpointDetail>> = z.record(z.string().min(1), checkpointDetailSchema).parse({
  // 1. Khu hồ Mạc — slug: khu-ho-mac
  // Khi có ảnh QR đã nén WebP, bỏ chú thích 2 dòng thumbnail / images bên dưới:
  // thumbnail: '/assets/map/checkpoints/khu-ho-mac/thumb.webp',
  // images: ['/assets/map/checkpoints/khu-ho-mac/01.webp', '/assets/map/checkpoints/khu-ho-mac/02.webp'],
  'b0519e7e-a67d-4761-bc25-7f33f588d2f6': {
    category: {
      vi: 'THAM QUAN · ĐIỂM DỪNG CHÂN',
      en: 'SIGHTSEEING · REST HUB',
    },
    hours: {
      vi: 'Mở cửa 07:00 – 18:00',
      en: 'Open 07:00 – 18:00',
    },
    tags: [
      { vi: 'Chèo thuyền', en: 'Boating' },
      { vi: 'Cắm trại', en: 'Camping' },
      { vi: 'Nhà sàn', en: 'Stilt Houses' },
      { vi: 'Đường dạo ven hồ', en: 'Lakeside Trail' },
    ],
    paragraphs: [
      {
        vi: 'Hồ nước tự nhiên yên bình nằm gọn dưới chân dãy núi đá vôi và cánh rừng nguyên sinh xanh thẳm, cách cổng Vườn khoảng 1,5 km. Đây là điểm dừng chân lý tưởng để dạo bộ ven hồ, chèo thuyền kayak, ngắm đom đóm vào buổi tối hoặc nghỉ qua đêm trong khu nhà sàn truyền thống.',
        en: 'A tranquil natural lake nestled at the foot of limestone mountains and dense ancient rainforest, about 1.5 km from the park entrance. It is an ideal stop for lakeside strolls, kayaking, evening firefly watching, and staying overnight in traditional stilt houses.',
      },
      {
        vi: 'Từ khu hồ Mạc, du khách dễ dàng tiếp tục hành trình sâu vào lõi rừng hướng tới Động Người Xưa và trung tâm Bống, hoặc thư giãn tại khu dịch vụ sinh thái, quán cà phê và bãi cắm trại ven mặt nước.',
        en: 'From Mac Lake Area, visitors can continue deeper into the forest toward Prehistoric Man Cave and Bong Center, or unwind at the eco-lodge, lakeside cafe, and shaded picnic grounds.',
      },
    ],
    facts: {
      bestTime: { vi: 'Sáng sớm & Hoàng hôn', en: 'Morning & Sunset' },
      difficulty: { vi: 'Dễ (phù hợp gia đình)', en: 'Easy (Family-friendly)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Nhà sàn, Cà phê, Nhà vệ sinh', en: 'Eco-lodge, Cafe, Restrooms' },
    },
  },

  // 2. Động Người Xưa — slug: dong-nguoi-xua
  // thumbnail: '/assets/map/checkpoints/dong-nguoi-xua/thumb.webp',
  // images: ['/assets/map/checkpoints/dong-nguoi-xua/01.webp', '/assets/map/checkpoints/dong-nguoi-xua/02.webp'],
  '9e7d1a73-50a9-4fc9-9125-880c7700a29c': {
    category: {
      vi: 'KHẢO CỔ · HANG ĐỘNG',
      en: 'ARCHAEOLOGY · CAVE',
    },
    hours: {
      vi: 'Mở cửa 07:30 – 17:00',
      en: 'Open 07:30 – 17:00',
    },
    tags: [
      { vi: 'Di chỉ 7.500 năm', en: '7,500-Year Site' },
      { vi: 'Bậc đá lên hang', en: 'Stone Steps' },
      { vi: 'Động đá vôi', en: 'Limestone Cave' },
    ],
    paragraphs: [
      {
        vi: 'Di chỉ khảo cổ học quan trọng bậc nhất tại Vườn Quốc gia Cúc Phương, nơi các nhà khoa học phát hiện dấu tích cư trú và mộ táng của người tiền sử có niên đại khoảng 7.500 năm trước cùng nhiều công cụ đá, vỏ nhuyễn thể.',
        en: 'One of the most significant archaeological sites in Cuc Phuong National Park, where researchers uncovered prehistoric habitation layers, burial sites dating back roughly 7,500 years, stone tools, and ancient shell remains.',
      },
      {
        vi: 'Lối lên cửa hang gồm hơn 200 bậc đá uốn lượn dưới tán rừng rậm mát mẻ. Bên trong động mát quanh năm và có không gian rộng; du khách nên mang giày bám tốt và đèn pin nhỏ khi tham quan các ngách sâu.',
        en: 'A shaded trail of over 200 stone steps climbs through dense forest to the cave mouth. Inside, the limestone chambers stay cool year-round; sturdy shoes and a small flashlight are recommended.',
      },
    ],
    facts: {
      bestTime: { vi: '08:00 – 15:30 (đủ ánh sáng)', en: '08:00 – 15:30 (best daylight)' },
      difficulty: { vi: 'Trung bình (leo bậc đá)', en: 'Moderate (stone stairs)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Bãi đỗ xe, Biển chỉ dẫn', en: 'Parking, Info signs' },
    },
  },

  // 3. Rừng nguyên sinh cây Đăng — slug: rung-nguyen-sinh-cay-dang
  // thumbnail: '/assets/map/checkpoints/rung-nguyen-sinh-cay-dang/thumb.webp',
  // images: ['/assets/map/checkpoints/rung-nguyen-sinh-cay-dang/01.webp', '/assets/map/checkpoints/rung-nguyen-sinh-cay-dang/02.webp'],
  'c6927bf4-9d1e-4de3-9317-19c91d6a7cd6': {
    category: {
      vi: 'RỪNG NGUYÊN SINH · CỔ THỤ',
      en: 'PRIMARY FOREST · ANCIENT TREE',
    },
    hours: {
      vi: 'Tham quan ban ngày (07:30 – 16:30)',
      en: 'Daytime visit (07:30 – 16:30)',
    },
    tags: [
      { vi: 'Cây Đăng cổ thụ', en: 'Ancient Dang Tree' },
      { vi: 'Rừng mưa nhiệt đới', en: 'Rainforest' },
      { vi: 'Đi bộ đường mòn', en: 'Forest Trek' },
    ],
    paragraphs: [
      {
        vi: 'Khu rừng nguyên sinh tiêu biểu cho hệ sinh thái rừng mưa nhiệt đới trên núi đá vôi với nhiều tầng tán rậm rạp, dây leo thân gỗ và điểm nhấn là cây Đăng cổ thụ hàng trăm năm tuổi cao vút, bộ rễ bạnh vè ôm chặt sườn núi.',
        en: 'A prime section of tropical limestone rainforest featuring multi-layered canopies, giant woody vines, and the towering centuries-old Dang tree with massive buttress roots gripping the hillside.',
      },
      {
        vi: 'Đường mòn xuyên rừng rợp bóng mát, rất thích hợp để quan sát thực vật đặc hữu, nấm rừng và bướm vào mùa xuân – hè. Hãy đi theo lối mòn có sẵn, mang nước uống và tránh rời khỏi tuyến khi trời sắp tối.',
        en: 'The shaded forest trail offers a rewarding walk to spot endemic flora, forest fungi, and seasonal butterflies. Stay on the marked path, carry drinking water, and allow time to return before dusk.',
      },
    ],
    facts: {
      bestTime: { vi: 'Tháng 4 – 5 (mùa bướm) & Sáng', en: 'Apr – May (butterflies) & Morning' },
      difficulty: { vi: 'Trung bình (đường mòn rừng)', en: 'Moderate (forest trail)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Lối mòn đánh dấu, Điểm nghỉ chân', en: 'Marked trail, Rest stop' },
    },
  },
});

export function getCheckpointDetail(checkpointId: string): CheckpointDetail | undefined {
  return CHECKPOINT_DETAILS[checkpointId];
}
