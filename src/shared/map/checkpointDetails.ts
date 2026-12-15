// Nội dung giới thiệu tĩnh song ngữ VI/EN cho toàn bộ 15 điểm dừng có tọa độ trên Park Map (spec-Map v1.2
// US-MAP-03.6, OD-MAP-15; specs/015-park-map/refactor-plan.md). Không sửa DB/M03: hiển thị tự động theo ngôn ngữ
// hiện hành của du khách; ảnh marker & carousel lấy tự động từ ảnh QR của điểm dừng (ưu tiên ảnh tĩnh nếu có).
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
  /** Tối đa 4 chip hoạt động / đặc trưng ngắn (hiển thị 1 hàng ngang). */
  tags: z.array(bilingualTextSchema).min(1).max(4).optional(),
  /** Ảnh đại diện vuông tĩnh (80×80 WebP) nếu muốn ghi đè ảnh QR tự động. */
  thumbnail: mapAssetPathSchema.optional(),
  /** Danh sách ảnh carousel tĩnh nếu muốn ghi đè ảnh QR tự động. */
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

/** 3 điểm nổi bật ưu tiên đưa lên đầu thanh cuộn ngang (refactor-plan.md §3.1). */
export const FEATURED_CHECKPOINT_IDS: readonly string[] = [
  'b0519e7e-a67d-4761-bc25-7f33f588d2f6', // Khu hồ Mạc
  '9e7d1a73-50a9-4fc9-9125-880c7700a29c', // Động Người Xưa
  'c6927bf4-9d1e-4de3-9317-19c91d6a7cd6', // Rừng nguyên sinh cây Đăng
];

export const CHECKPOINT_DETAILS: Readonly<Record<string, CheckpointDetail>> = z.record(z.string().min(1), checkpointDetailSchema).parse({
  // 1. Khu hồ Mạc
  'b0519e7e-a67d-4761-bc25-7f33f588d2f6': {
    category: { vi: 'THAM QUAN · ĐIỂM DỪNG CHÂN', en: 'SIGHTSEEING · REST HUB' },
    hours: { vi: 'Mở cửa 07:00 – 18:00', en: 'Open 07:00 – 18:00' },
    tags: [
      { vi: 'Chèo thuyền', en: 'Boating' },
      { vi: 'Cắm trại', en: 'Camping' },
      { vi: 'Nhà sàn', en: 'Stilt Houses' },
      { vi: 'Đường ven hồ', en: 'Lakeside Trail' },
    ],
    paragraphs: [
      {
        vi: 'Hồ nước tự nhiên yên bình nằm gọn dưới chân dãy núi đá vôi và cánh rừng nguyên sinh xanh thẳm, cách cổng Vườn khoảng 1,5 km. Đây là điểm dừng chân lý tưởng để dạo bộ ven hồ, chèo thuyền kayak, ngắm đom đóm buổi tối hoặc nghỉ qua đêm trong khu nhà sàn truyền thống.',
        en: 'A tranquil natural lake nestled at the foot of limestone mountains and dense ancient rainforest, about 1.5 km from the park entrance. It is an ideal stop for lakeside strolls, kayaking, evening firefly watching, and overnight stays in traditional stilt houses.',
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
      facilities: { vi: 'Nhà sàn, Cà phê, WC', en: 'Eco-lodge, Cafe, Restrooms' },
    },
  },

  // 2. Động Người Xưa
  '9e7d1a73-50a9-4fc9-9125-880c7700a29c': {
    category: { vi: 'KHẢO CỔ · HANG ĐỘNG', en: 'ARCHAEOLOGY · CAVE' },
    hours: { vi: 'Mở cửa 07:30 – 17:00', en: 'Open 07:30 – 17:00' },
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
      bestTime: { vi: '08:00 – 15:30 (đủ sáng)', en: '08:00 – 15:30 (daylight)' },
      difficulty: { vi: 'Trung bình (leo bậc đá)', en: 'Moderate (stone stairs)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Bãi đỗ xe, Biển chỉ dẫn', en: 'Parking, Info signs' },
    },
  },

  // 3. Rừng nguyên sinh cây Đăng
  'c6927bf4-9d1e-4de3-9317-19c91d6a7cd6': {
    category: { vi: 'RỪNG NGUYÊN SINH · CỔ THỤ', en: 'PRIMARY FOREST · ANCIENT TREE' },
    hours: { vi: 'Tham quan 07:30 – 16:30', en: 'Visit 07:30 – 16:30' },
    tags: [
      { vi: 'Cây Đăng cổ thụ', en: 'Ancient Dang Tree' },
      { vi: 'Rừng mưa nhiệt đới', en: 'Rainforest' },
      { vi: 'Đường mòn rừng', en: 'Forest Trek' },
    ],
    paragraphs: [
      {
        vi: 'Khu rừng nguyên sinh tiêu biểu cho hệ sinh thái rừng mưa nhiệt đới trên núi đá vôi với nhiều tầng tán rậm rạp, dây leo thân gỗ và điểm nhấn là cây Đăng cổ thụ hàng trăm năm tuổi cao vút, bộ rễ bạnh vè ôm chặt sườn núi.',
        en: 'A prime section of tropical limestone rainforest featuring multi-layered canopies, giant woody vines, and the towering centuries-old Dang tree with massive buttress roots gripping the hillside.',
      },
      {
        vi: 'Đường mòn xuyên rừng rợp bóng mát, rất thích hợp để quan sát thực vật đặc hữu, nấm rừng và bướm vào mùa xuân – hè. Hãy đi theo lối mòn có sẵn, mang nước uống và trở ra trước khi trời tối.',
        en: 'The shaded forest trail offers a rewarding walk to spot endemic flora, forest fungi, and seasonal butterflies. Stay on the marked path, carry drinking water, and allow time to return before dusk.',
      },
    ],
    facts: {
      bestTime: { vi: 'Tháng 4 – 5 & Buổi sáng', en: 'Apr – May & Morning' },
      difficulty: { vi: 'Trung bình (đường mòn)', en: 'Moderate (forest trail)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Lối mòn, Điểm nghỉ chân', en: 'Marked trail, Rest stop' },
    },
  },

  // 4. Trung tâm du khách
  'ff11b1a1-438f-4d37-9f80-4ced49f3ac08': {
    category: { vi: 'ĐIỂM XUẤT PHÁT · HƯỚNG DẪN', en: 'VISITOR HUB · INFO' },
    hours: { vi: 'Mở cửa 07:00 – 17:30', en: 'Open 07:00 – 17:30' },
    tags: [
      { vi: 'Thông tin tuyến', en: 'Trail Info' },
      { vi: 'Thuê xe đạp', en: 'Bike Rental' },
      { vi: 'Đặt hướng dẫn viên', en: 'Guided Tours' },
    ],
    paragraphs: [
      {
        vi: 'Điểm đón tiếp chính ngay khu trụ sở Vườn Quốc gia Cúc Phương, nơi du khách tìm hiểu bản đồ tuyến tham quan, cập nhật tình trạng đường rừng và đăng ký các chương trình giáo dục môi trường hoặc hướng dẫn viên bản địa.',
        en: 'The main welcome hub near the Cuc Phuong headquarters where visitors can review trail conditions, pick up park guidance, and arrange local guides or environmental education programs.',
      },
      {
        vi: 'Khu vực có không gian trưng bày tổng quan về đa dạng sinh học Cúc Phương, quầy lưu niệm sản phẩm địa phương, cùng các dịch vụ thuê xe đạp và nghỉ ngơi trước khi vào rừng.',
        en: 'The center features introductory exhibits on Cuc Phuong biodiversity, local handicrafts, bicycle rentals, and rest areas before heading deeper into the park.',
      },
    ],
    facts: {
      bestTime: { vi: 'Đầu buổi sáng (07:30)', en: 'Early morning (07:30)' },
      difficulty: { vi: 'Rất dễ (đường bằng)', en: 'Very easy (flat)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Quầy vé, WC, Gửi xe', en: 'Tickets, Restrooms, Parking' },
    },
  },

  // 5. Bảo tàng Cúc Phương
  'cd7d93a0-13fa-49f4-98af-8429a5035860': {
    category: { vi: 'BẢO TÀNG · GIÁO DỤC', en: 'MUSEUM · EDUCATION' },
    hours: { vi: 'Mở cửa 08:00 – 17:00', en: 'Open 08:00 – 17:00' },
    tags: [
      { vi: 'Mẫu vật sinh học', en: 'Specimens' },
      { vi: 'Hóa thạch cổ đại', en: 'Fossils' },
      { vi: 'Phù hợp trẻ em', en: 'Kid-friendly' },
    ],
    paragraphs: [
      {
        vi: 'Nơi lưu giữ và trưng bày hàng nghìn mẫu vật quý giá về hệ động thực vật, côn trùng, nấm và mẫu khảo cổ của Cúc Phương, bao gồm cả hóa thạch bò sát biển niên đại hơn 200 triệu năm.',
        en: 'Home to thousands of curated specimens covering Cuc Phuong flora, fauna, insects, fungi, and archaeological finds, including marine reptile fossils over 200 million years old.',
      },
      {
        vi: 'Không gian trưng bày trong nhà thoáng mát, rất phù hợp để gia đình và học sinh tìm hiểu tổng quan về giá trị bảo tồn trước hoặc sau chuyến đi bộ trong rừng.',
        en: 'A cool indoor gallery ideal for families and students to learn about regional conservation heritage before or after exploring the forest trails.',
      },
    ],
    facts: {
      bestTime: { vi: 'Bất kỳ lúc nào trong ngày', en: 'Anytime during opening' },
      difficulty: { vi: 'Rất dễ (trong nhà)', en: 'Very easy (indoor)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Phòng trưng bày, WC', en: 'Exhibit halls, Restrooms' },
    },
  },

  // 6. Trung tâm Cứu hộ Linh trưởng nguy cấp
  '30c8454b-7365-4425-bbfc-c18d6c1fcbd8': {
    category: { vi: 'BẢO TỒN · CỨU HỘ ĐỘNG VẬT', en: 'WILDLIFE RESCUE · PRIMATES' },
    hours: { vi: 'Tham quan 08:30 – 11:30 · 13:30 – 16:30', en: 'Visits 08:30 – 11:30 · 13:30 – 16:30' },
    tags: [
      { vi: 'Voọc mông trắng', en: 'Delacour Langur' },
      { vi: 'Cứu hộ & Tái thả', en: 'Rescue & Release' },
      { vi: 'Đi cùng hướng dẫn', en: 'Guided Visit' },
    ],
    paragraphs: [
      {
        vi: 'Trung tâm tiên phong tại Đông Nam Á trong công tác cứu hộ, phục hồi và nhân giống bảo tồn các loài linh trưởng quý hiếm đặc hữu của Việt Nam như Voọc mông trắng, Voọc Cát Bà, Voọc chà vá và Vượn đen má trắng.',
        en: 'A pioneering rescue and conservation facility in Southeast Asia dedicated to rehabilitating and breeding endangered Vietnamese primates including Delacour langurs, Cat Ba langurs, douc langurs, and gibbons.',
      },
      {
        vi: 'Du khách tham quan theo nhóm có hướng dẫn viên thuyết minh để giữ không gian yên tĩnh cho động vật; không gây ồn, không chạm vào chuồng và không cho động vật ăn.',
        en: 'Visits are guided in small groups to minimize stress on the animals; please keep quiet, stay behind barriers, and never feed the primates.',
      },
    ],
    facts: {
      bestTime: { vi: 'Buổi sáng (linh trưởng hoạt động)', en: 'Morning (active hours)' },
      difficulty: { vi: 'Dễ (đi bộ nhẹ)', en: 'Easy (short walk)' },
      ticket: { vi: 'Đóng góp bảo tồn tại cổng', en: 'Conservation fee at center' },
      facilities: { vi: 'Hướng dẫn viên, Nhà trưng bày', en: 'Guided tour, Info room' },
    },
  },

  // 7. Trung tâm Bảo tồn Rùa
  'cd2dae13-c95c-491a-8a14-64542f0cbb9e': {
    category: { vi: 'BẢO TỒN · CỨU HỘ RÙA', en: 'WILDLIFE RESCUE · TURTLES' },
    hours: { vi: 'Mở cửa 08:00 – 17:00', en: 'Open 08:00 – 17:00' },
    tags: [
      { vi: 'Rùa cạn & Rùa nước ngọt', en: 'Tortoises & Turtles' },
      { vi: 'Khu ấp trứng', en: 'Hatchery' },
      { vi: 'Giáo dục bảo tồn', en: 'Conservation' },
    ],
    paragraphs: [
      {
        vi: 'Nơi chăm sóc, cứu hộ và nhân giống hơn 20 loài rùa cạn và rùa nước ngọt bản địa bị đe dọa tuyệt chủng ở Việt Nam, trong đó có nhiều loài cực kỳ nguy cấp như Rùa hộp trán vàng và Rùa Trung Bộ.',
        en: 'A sanctuary rescuing, caring for, and breeding over 20 native species of threatened Vietnamese tortoises and freshwater turtles, including critically endangered box turtles and Vietnamese pond turtles.',
      },
      {
        vi: 'Du khách có thể quan sát môi trường sống bán tự nhiên của các loài rùa, khu ấp nở rùa con và tìm hiểu cách chung tay bảo vệ rùa hoang dã trước nạn buôn bán trái phép.',
        en: 'Visitors can view semi-natural enclosures, learn about hatchling care, and discover how conservationists work to protect native turtles from illegal wildlife trade.',
      },
    ],
    facts: {
      bestTime: { vi: '08:30 – 11:00 & 14:00 – 16:30', en: '08:30 – 11:00 & 14:00 – 16:30' },
      difficulty: { vi: 'Rất dễ (đường lát phẳng)', en: 'Very easy (paved path)' },
      ticket: { vi: 'Gồm trong vé / Đóng góp tự nguyện', en: 'Included / Optional donation' },
      facilities: { vi: 'Biển thuyết minh song ngữ', en: 'Bilingual exhibits' },
    },
  },

  // 8. Chương trình Bảo tồn Thú ăn thịt và Tê tê
  '0fd52f1d-a3af-4523-a82a-f539ba3101b6': {
    category: { vi: 'BẢO TỒN · TÊ TÊ & THÚ NHỎ', en: 'CONSERVATION · PANGOLINS' },
    hours: { vi: 'Tham quan theo khung giờ hướng dẫn', en: 'Guided visiting hours' },
    tags: [
      { vi: 'Tê tê Java', en: 'Sunda Pangolin' },
      { vi: 'Cầy & Mèo rừng', en: 'Civets & Wild Cats' },
      { vi: 'Nhà giáo dục bảo tồn', en: 'Education Center' },
    ],
    paragraphs: [
      {
        vi: 'Trung tâm cứu hộ và phục hồi cho các loài thú ăn thịt nhỏ và tê tê quý hiếm của Việt Nam như Tê tê Java, Cầy vằn Bắc, Mèo rừng và Rái cá — những loài chịu tác động nặng nề nhất từ săn bắt trái phép.',
        en: 'A specialized rehabilitation center protecting Vietnam’s threatened small carnivores and pangolins—including Sunda pangolins, Owston civets, leopard cats, and otters—rescued from illegal trafficking.',
      },
      {
        vi: 'Không gian giáo dục bảo tồn trực quan giúp du khách hiểu rõ tập tính sống về đêm của tê tê, lý do khu cứu hộ cần hạn chế tiếp xúc trực tiếp và hành trình tái thả chúng về rừng tự nhiên.',
        en: 'Interactive conservation exhibits explain the nocturnal habits of pangolins, why rescue enclosures stay strictly secluded, and how recovered animals are returned to the wild.',
      },
    ],
    facts: {
      bestTime: { vi: 'Buổi sáng & Đầu giờ chiều', en: 'Morning & Early afternoon' },
      difficulty: { vi: 'Dễ (đường bằng)', en: 'Easy (level walk)' },
      ticket: { vi: 'Theo chương trình tham quan', en: 'Via guided program' },
      facilities: { vi: 'Nhà trưng bày giáo dục', en: 'Education center' },
    },
  },

  // 9. Trung tâm Bống
  '6f7d9bf1-6e4f-470e-b252-888a9eac7988': {
    category: { vi: 'TRUNG TÂM LÕI RỪNG · NGHỈ CHÂN', en: 'FOREST CORE · BASE CAMP' },
    hours: { vi: 'Mở cửa 07:00 – 18:00', en: 'Open 07:00 – 18:00' },
    tags: [
      { vi: 'Cách cổng 20 km', en: '20 km Inside Park' },
      { vi: 'Bắt đầu tuyến cổ thụ', en: 'Trailhead Hub' },
      { vi: 'Nghỉ nhà sàn', en: 'Forest Lodge' },
    ],
    paragraphs: [
      {
        vi: 'Trạm trung tâm nằm sâu khoảng 20 km trong lõi rừng nguyên sinh Cúc Phương, nơi không có sóng điện thoại — mang lại trải nghiệm hòa mình trọn vẹn vào thiên nhiên yên tĩnh.',
        en: 'Located roughly 20 km deep inside the primary forest core with no mobile signal, Bong Center offers an immersive, unplugged base surrounded by towering jungle.',
      },
      {
        vi: 'Đây là điểm xuất phát chính của các tuyến đi bộ nổi tiếng nhất Cúc Phương: Cây Chò ngàn năm, Động Sơn Cung, Đỉnh Mây Bạc và Cây Sấu cổ thụ, đồng thời có khu nhà sàn, nhà ăn và quầy hướng dẫn.',
        en: 'It serves as the trailhead for Cuc Phuong’s signature hikes—Thousand-Year-Old Cho Tree, Son Cung Cave, May Bac Peak, and Ancient Sau Tree—with rustic stilt-house lodging and dining.',
      },
    ],
    facts: {
      bestTime: { vi: '08:00 – 15:00 (đủ giờ đi bộ)', en: '08:00 – 15:00 (for hikes)' },
      difficulty: { vi: 'Dễ (trạm xuất phát)', en: 'Easy (base area)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Nhà sàn, Ăn uống, WC', en: 'Lodge, Dining, Restrooms' },
    },
  },

  // 10. Vườn thực vật
  '813d1776-00d6-4fb6-9b68-cff07fa98ccb': {
    category: { vi: 'THỰC VẬT · SINH THÁI', en: 'BOTANICAL · FLORA' },
    hours: { vi: 'Mở cửa 07:30 – 17:00', en: 'Open 07:30 – 17:00' },
    tags: [
      { vi: 'Loài cây quý hiếm', en: 'Rare Flora' },
      { vi: 'Đường đi bộ nhẹ', en: 'Gentle Walk' },
      { vi: 'Biển tên khoa học', en: 'Labeled Species' },
    ],
    paragraphs: [
      {
        vi: 'Khu sưu tập và bảo tồn nguồn gen các loài thực vật quý hiếm, cây gỗ lớn và cây thuốc đặc hữu của Cúc Phương cũng như Việt Nam, nằm ngay gần khu vực trung tâm rừng.',
        en: 'A living collection conserving rare timber trees, endemic woodland species, and medicinal plants native to Cuc Phuong and across Vietnam.',
      },
      {
        vi: 'Các lối đi bộ rợp bóng cây có gắn biển tên khoa học giúp du khách dễ dàng nhận biết nhiều loài lan rừng, dương xỉ và cây thân gỗ cổ thụ mà không cần đi quá xa.',
        en: 'Shaded footpaths with botanical labels let visitors identify forest orchids, ferns, and heritage hardwoods on an easy, accessible loop.',
      },
    ],
    facts: {
      bestTime: { vi: 'Buổi sáng mát mẻ', en: 'Cool morning hours' },
      difficulty: { vi: 'Dễ (đi bộ nhẹ)', en: 'Easy (gentle loop)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Biển tên cây, Ghế nghỉ', en: 'Plant signs, Benches' },
    },
  },

  // 11. Cây Chò ngàn năm
  '76239a4b-bd7d-4669-8c40-636b7a638a84': {
    category: { vi: 'BIỂU TƯỢNG · CỔ THỤ', en: 'LANDMARK · ANCIENT TREE' },
    hours: { vi: 'Nên xuất phát trước 15:00', en: 'Start hike before 15:00' },
    tags: [
      { vi: 'Vòng đi bộ ~6 km', en: '~6 km Loop' },
      { vi: 'Cây cao ~45 m', en: '~45 m Tall' },
      { vi: 'Rừng nguyên sinh', en: 'Old-Growth Forest' },
    ],
    paragraphs: [
      {
        vi: 'Cây Chò chỉ cổ thụ nổi tiếng nhất Cúc Phương với tuổi đời ước tính khoảng 1.000 năm, cao gần 45 mét và chu vi gốc phải hơn 20 người ôm mới xuể — biểu tượng sức sống bền bỉ của rừng già.',
        en: 'Cuc Phuong’s most iconic ancient tree—a towering Parashorea chinensis estimated at 1,000 years old, reaching nearly 45 meters high with a massive trunk requiring over 20 people to encircle.',
      },
      {
        vi: 'Cung đường vòng khoảng 6 km từ Trung tâm Bống xuyên qua nhiều tầng rừng rậm, dây leo khổng lồ và đi qua Động Sơn Cung; nên mang giày thể thao bám tốt, nước uống và thuốc chống vắt mùa ẩm.',
        en: 'The ~6 km forest loop from Bong Center winds past giant vines and Son Cung Cave; wear grippy hiking shoes, bring plenty of water, and pack leech repellent in humid months.',
      },
    ],
    facts: {
      bestTime: { vi: '08:00 – 14:30', en: '08:00 – 14:30' },
      difficulty: { vi: 'Trung bình (~2–3 giờ)', en: 'Moderate (~2–3 hrs)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Đường lát đá & đường mòn', en: 'Stone steps & forest trail' },
    },
  },

  // 12. Động Sơn Cung
  '9730cf4a-66e3-461c-b42d-832e640b3ea5': {
    category: { vi: 'HANG ĐỘNG · ĐƯỜNG MÒN', en: 'CAVE · FOREST TRAIL' },
    hours: { vi: 'Tham quan ban ngày', en: 'Daytime visit' },
    tags: [
      { vi: 'Trên tuyến Cây Chò', en: 'On Cho Tree Loop' },
      { vi: 'Nhũ đá tự nhiên', en: 'Stalactites' },
      { vi: 'Cần đèn pin nhỏ', en: 'Bring Flashlight' },
    ],
    paragraphs: [
      {
        vi: 'Hang đá vôi tự nhiên nằm ngay trên cung đường mòn đi Cây Chò ngàn năm từ Trung tâm Bống, nổi bật với vòm hang mát lạnh và nhiều khối nhũ đá hình thù kỳ thú hình thành qua hàng triệu năm.',
        en: 'A natural limestone cave situated along the trail between Bong Center and the Thousand-Year-Old Cho Tree, featuring cool rock chambers and sculptural stalactite formations.',
      },
      {
        vi: 'Nền hang có đoạn ẩm và trơn khi trời mưa; du khách nên di chuyển chậm, dùng đèn pin soi đường và không chạm tay vào các khối nhũ đá tự nhiên.',
        en: 'The cave floor can be damp and slippery after rain; step carefully, use a flashlight, and avoid touching the natural rock formations.',
      },
    ],
    facts: {
      bestTime: { vi: '08:30 – 15:00', en: '08:30 – 15:00' },
      difficulty: { vi: 'Trung bình (đường rừng)', en: 'Moderate (forest trail)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Lối mòn đánh dấu', en: 'Marked trail' },
    },
  },

  // 13. Cây Sấu cổ thụ
  'ae9196c7-003e-4d88-8ab2-cad36809c2d1': {
    category: { vi: 'CỔ THỤ · KHÁM PHÁ RỪNG', en: 'ANCIENT TREE · TREKKING' },
    hours: { vi: 'Nên đi trước 14:30', en: 'Start before 14:30' },
    tags: [
      { vi: 'Rễ bạnh vè khổng lồ', en: 'Giant Buttress Roots' },
      { vi: 'Tuyến từ Bống', en: 'From Bong Center' },
      { vi: 'Rừng nguyên sinh', en: 'Primary Forest' },
    ],
    paragraphs: [
      {
        vi: 'Cây Sấu cổ thụ hàng trăm năm tuổi nổi tiếng với bộ rễ bạnh vè cao quá đầu người trải rộng như những bức tường gỗ tự nhiên giữa lòng rừng nguyên sinh Cúc Phương.',
        en: 'A centuries-old Dracontomelon tree celebrated for its colossal buttress roots towering taller than a person like natural wooden walls deep inside the rainforest.',
      },
      {
        vi: 'Đường mòn từ Trung tâm Bống yên tĩnh và ít đông hơn tuyến Cây Chò, rất thích hợp cho người thích đi bộ đường rừng chậm rãi, chụp ảnh thiên nhiên và lắng nghe tiếng chim rừng.',
        en: 'The trail from Bong Center is quieter than the Cho Tree loop, making it a favorite for unhurried forest walks, nature photography, and birdwatching.',
      },
    ],
    facts: {
      bestTime: { vi: 'Buổi sáng (08:00 – 11:30)', en: 'Morning (08:00 – 11:30)' },
      difficulty: { vi: 'Trung bình (~2 giờ)', en: 'Moderate (~2 hrs)' },
      ticket: { vi: 'Gồm trong vé vào Vườn', en: 'Included in park entrance' },
      facilities: { vi: 'Lối mòn rừng nguyên sinh', en: 'Natural forest path' },
    },
  },

  // 14. Đỉnh Mây Bạc
  '1fa78d40-12af-4d3b-b828-d458a68e4e53': {
    category: { vi: 'LEO NÚI · TOÀN CẢNH', en: 'SUMMIT HIKE · VIEWPOINT' },
    hours: { vi: 'Xuất phát sớm (07:30 – 10:30)', en: 'Start early (07:30 – 10:30)' },
    tags: [
      { vi: 'Cao 648 m', en: '648 m Summit' },
      { vi: 'Cần hướng dẫn viên', en: 'Guide Recommended' },
      { vi: 'Ngắm toàn cảnh Vườn', en: 'Panoramic View' },
    ],
    paragraphs: [
      {
        vi: 'Đỉnh núi cao nhất của Vườn Quốc gia Cúc Phương (648 m so với mực nước biển). Từ đỉnh Mây Bạc vào ngày trời quang, du khách có thể phóng tầm mắt ngắm trọn biển rừng xanh ngút ngàn và dãy núi đá vôi trùng điệp.',
        en: 'The highest peak in Cuc Phuong National Park at 648 meters above sea level. On clear days, the summit rewards hikers with sweeping views across the vast jungle canopy and limestone ridges.',
      },
      {
        vi: 'Cung leo núi dốc đá nhiều đoạn gồ ghề, mất khoảng 3–4 giờ khứ hồi từ Trung tâm Bống; khuyến nghị đi cùng hướng dẫn viên, mang giày leo núi bám tốt và ít nhất 1,5 lít nước mỗi người.',
        en: 'The steep rocky ascent takes roughly 3–4 hours round-trip from Bong Center; a local guide, sturdy hiking boots, and at least 1.5 liters of water per person are strongly advised.',
      },
    ],
    facts: {
      bestTime: { vi: 'Mùa khô (tháng 11 – 4)', en: 'Dry season (Nov – Apr)' },
      difficulty: { vi: 'Khó (dốc đá cao)', en: 'Challenging (steep rock)' },
      ticket: { vi: 'Cần đăng ký hướng dẫn viên', en: 'Guided trek recommended' },
      facilities: { vi: 'Điểm ngắm cảnh trên đỉnh', en: 'Summit lookout' },
    },
  },

  // 15. Bản Khanh (bản Mường)
  'e2a5e66b-86d5-4279-b3f5-5d86b68675e5': {
    category: { vi: 'VĂN HÓA · CỘNG ĐỒNG MƯỜNG', en: 'CULTURE · MUONG VILLAGE' },
    hours: { vi: 'Tham quan & Homestay', en: 'Day visit & Homestay' },
    tags: [
      { vi: 'Văn hóa người Mường', en: 'Muong Heritage' },
      { vi: 'Nhà sàn truyền thống', en: 'Stilt Homestay' },
      { vi: 'Tuyến xuyên rừng', en: 'Cross-Park Trek' },
    ],
    paragraphs: [
      {
        vi: 'Bản làng yên bình của đồng bào dân tộc Mường nằm bên dòng sông Bưởi ở rìa tây Vườn Quốc gia Cúc Phương, là điểm kết thúc giàu trải nghiệm văn hóa của các tuyến đi bộ xuyên rừng từ Trung tâm Bống.',
        en: 'A peaceful Muong ethnic village beside the Buoi River on the western edge of Cuc Phuong National Park, serving as the cultural finale for cross-park treks from Bong Center.',
      },
      {
        vi: 'Tại đây du khách có thể thưởng thức ẩm thực địa phương, nghỉ nhà sàn homestay cùng người dân bản địa và trải nghiệm nhịp sống mộc mạc giữa thung lũng núi rừng.',
        en: 'Visitors can enjoy traditional Muong cuisine, stay in welcoming family stilt-house homestays, and experience rural valley life surrounded by forested hills.',
      },
    ],
    facts: {
      bestTime: { vi: 'Cuối tuần & Mùa khô', en: 'Weekends & Dry season' },
      difficulty: { vi: 'Khó (nếu đi bộ xuyên rừng)', en: 'Challenging (via forest trek)' },
      ticket: { vi: 'Đặt trước tuyến & homestay', en: 'Advance tour/stay booking' },
      facilities: { vi: 'Homestay nhà sàn, Ẩm thực', en: 'Homestays, Local meals' },
    },
  },
});

export function getCheckpointDetail(checkpointId: string): CheckpointDetail | undefined {
  return CHECKPOINT_DETAILS[checkpointId];
}
