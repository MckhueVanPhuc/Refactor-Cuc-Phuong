# Refactor Plan — Park Map v1.2 (UI/UX, Khung nhìn sạch & Mẫu 3 điểm dừng song ngữ)

| Trường | Nội dung |
|---|---|
| Feature | Bản đồ VQG Cúc Phương (`specs/015-park-map/`) |
| Ngày lập | 2026-12-15 |
| Source of truth | [spec-Map.md](../../docs/spec/spec-Map.md) v1.2 (`OD-MAP-12`…`OD-MAP-15`), [function-list-Map.md](../../docs/function%20list/function-list-Map.md) v1.2, [design-system.md](../../docs/design/design-system.md) §7 |
| Phạm vi | **Chỉ frontend** (`assets/icons/`, `assets/map/`, `src/shared/map/`, `src/app/map/`, `src/shared/ui/tokens.css`, `vite.config.ts`, `e2e/park-map.spec.ts`). **Không sửa** database, Supabase migration, RPC hay M03 |
| Cách chia việc | **Chủ dự án (Owner):** dựng toàn bộ nền tảng refactor + **làm mẫu chuẩn 3 điểm dừng** · **Bạn cùng nhóm (Teammate):** bám theo mẫu để bổ sung ảnh QR và mô tả song ngữ VI/EN cho **12 điểm dừng còn lại** |

---

## 1. Mục tiêu & Vấn đề cần xử lý

1. **Sửa lỗi bản đồ thừa khoảng trắng ở mép trái & mép trên (`OD-MAP-13`):** Kẹp `maxBounds` và khung Toàn cảnh gọn trong rìa tile thực tế của `cuc-phuong.pmtiles` (`[105.46875, 19.97335]` → `[105.8203125, 20.63278]`) để bản đồ lấp đầy 100% khung hình điện thoại dọc, không lộ dải nền kem ở cả 4 cạnh.
2. **Nâng độ nét & độ tương phản bản đồ (`OD-MAP-13`):** Cải thiện màu rừng/đường mòn/ranh giới Vườn, tăng độ dày nét đường và cỡ/màu chữ địa danh trong `assets/map/style.json`; giới hạn `PARK_MAX_ZOOM` xuống `16.5` để tránh overzoom quá sâu từ tile gốc `maxzoom = 15`.
3. **Refactor icon & cơ chế nghỉ của bong bóng bản đồ (`OD-MAP-12`):** Cắt tròn và nén mẫu `icon map.png` vào `assets/icons/map-bubble-icon.png`; bỏ cơ chế trượt núp nửa ra ngoài mép sau 3 giây, thay bằng **đứng nguyên vị trí và mờ nhẹ tại chỗ** (`opacity` giảm + bóng mờ).
4. **Đổi giao diện màn bản đồ theo phong cách thiết kế mới (`OD-MAP-14`):**
   - Thanh trạng thái GPS dạng viên thuốc nổi (`floating pill`) phía trên bản đồ.
   - **Thanh cuộn ngang chọn nhanh điểm dừng** ngay dưới thanh GPS (nút `"Tất cả"` / `"All"` + danh sách điểm dừng có tọa độ; chạm điểm nào thì bản đồ `flyTo` phóng tới điểm đó và mở Bottom Sheet).
5. **Marker ảnh thật & Bottom Sheet chi tiết song ngữ VI/EN (`OD-MAP-15`):**
   - Marker dạng pin ảnh đại diện lấy từ 1 ảnh QR gắn tĩnh của điểm dừng (điểm chưa có ảnh fallback về chấm tròn icon lá); giữ nguyên viền sáng/dấu tích/sóng 1 lần cho điểm đã quét QR (`BR-MAP-03`, `BR-MAP-04`).
   - Bottom Sheet trượt từ đáy hiển thị trạng thái quét QR + khoảng cách GPS (nếu bật), nhãn phân loại/giờ mở cửa, chip hoạt động, thư viện ảnh lướt ngang (`1/N`, từ ảnh các QR của điểm dừng), đoạn mô tả chi tiết, và lưới thông tin nhanh 2×2 — toàn bộ song ngữ `{ vi, en }` tự động theo `LanguagePreference`.

---

## 2. Quyết định đã chốt (2026-12-15)

- [x] **1. Chạm bong bóng khi đang mờ (`US-MAP-01` mục 5):** **1 chạm mở bản đồ luôn** (bỏ quy tắc 2 chạm vì nút không còn bị núp nửa vào mép; kéo `> 8 px` vẫn chỉ di chuyển, không mở).
- [x] **2. Độ mờ khi nghỉ sau 3 giây (`R05`, `R06`):** Đứng nguyên vị trí ở mép, giảm `opacity` về **`0.55`** kèm bóng mờ dịu; khi chạm/kéo sáng rõ lại `opacity: 1`.
- [x] **3. Thanh cuộn ngang ở đầu bản đồ (`R10`):** 1 hàng chip gồm **"Tất cả" / "All"** ở đầu + danh sách **15 checkpoint có tọa độ** (đưa **3 điểm mẫu** lên đầu dãy để dễ thấy và kiểm thử ngay).
- [x] **4. 12 điểm chưa có ảnh QR & mô tả (`R14`, `R15`):** Giữ chấm tròn icon lá trên bản đồ + Bottom Sheet gọn (Tên VI/EN + Trạng thái *Đã quét QR / Chưa quét* + Khoảng cách GPS nếu bật), tự nâng cấp khi bổ sung dữ liệu vào `checkpointDetails.ts`.
- [x] **5. Nguồn ảnh & nội dung 3 điểm mẫu (`R12`):** Agent soạn sẵn bản nháp nội dung song ngữ VI/EN cho 3 điểm mẫu (*Khu hồ Mạc*, *Động Người Xưa*, *Rừng nguyên sinh cây Đăng*) theo phong cách ảnh 3 để Owner review/chỉnh; Owner cung cấp ảnh QR của 3 điểm khi triển khai Phase D.

---

## 3. Danh sách điểm dừng: 3 điểm mẫu & 12 điểm mở rộng

### 3.1. Nhóm mẫu — Owner làm trước (3 điểm)

| # | `slug` thư mục ảnh | `checkpointId` (khóa khớp M02) | Tên tiếng Việt | Tên tiếng Anh | Tọa độ (`lat, lng`) |
|---|---|---|---|---|---|
| 1 | `khu-ho-mac` | `b0519e7e-a67d-4761-bc25-7f33f588d2f6` | Khu hồ Mạc | Mac Lake Area | `20.25769, 105.70825` |
| 2 | `dong-nguoi-xua` | `9e7d1a73-50a9-4fc9-9125-880c7700a29c` | Động Người Xưa | Prehistoric Man Cave | `20.29362, 105.66837` |
| 3 | `rung-nguyen-sinh-cay-dang` | `c6927bf4-9d1e-4de3-9317-19c91d6a7cd6` | Rừng nguyên sinh cây Đăng | Dang Tree Primary Forest | `20.31678, 105.64055` |

### 3.2. Nhóm mở rộng — Teammate follow theo mẫu (12 điểm có tọa độ)

| # | `slug` thư mục ảnh | `checkpointId` | Tên tiếng Việt | Tên tiếng Anh |
|---|---|---|---|---|
| 4 | `ban-khanh` | `e2a5e66b-86d5-4279-b3f5-5d86b68675e5` | Bản Khanh (bản Mường) | Khanh Village (Muong ethnic village) |
| 5 | `bao-tang-cuc-phuong` | `cd7d93a0-13fa-49f4-98af-8429a5035860` | Bảo tàng Cúc Phương | Cuc Phuong Museum |
| 6 | `cay-cho-ngan-nam` | `76239a4b-bd7d-4669-8c40-636b7a638a84` | Cây Chò ngàn năm | Thousand-Year-Old Cho Tree |
| 7 | `cay-sau-co-thu` | `ae9196c7-003e-4d88-8ab2-cad36809c2d1` | Cây Sấu cổ thụ | Ancient Sau Tree |
| 8 | `thu-an-thit-va-te-te` | `0fd52f1d-a3af-4523-a82a-f539ba3101b6` | Chương trình Bảo tồn Thú ăn thịt và Tê tê | Carnivore and Pangolin Conservation Program |
| 9 | `dinh-may-bac` | `1fa78d40-12af-4d3b-b828-d458a68e4e53` | Đỉnh Mây Bạc | May Bac Peak |
| 10 | `dong-son-cung` | `9730cf4a-66e3-461c-b42d-832e640b3ea5` | Động Sơn Cung | Son Cung Cave |
| 11 | `trung-tam-bao-ton-rua` | `cd2dae13-c95c-491a-8a14-64542f0cbb9e` | Trung tâm Bảo tồn Rùa | Turtle Conservation Program |
| 12 | `trung-tam-bong` | `6f7d9bf1-6e4f-470e-b252-888a9eac7988` | Trung tâm Bống | Bong Forest Center |
| 13 | `cuu-ho-linh-truong` | `30c8454b-7365-4425-bbfc-c18d6c1fcbd8` | Trung tâm Cứu hộ Linh trưởng nguy cấp | Endangered Primate Rescue Center |
| 14 | `trung-tam-du-khach` | `ff11b1a1-438f-4d37-9f80-4ced49f3ac08` | Trung tâm du khách | Visitor Center |
| 15 | `vuon-thuc-vat` | `813d1776-00d6-4fb6-9b68-cff07fa98ccb` | Vườn thực vật | Botanical Garden |

*(2 điểm `Dấu tích cây chò cổ thụ` và `Vách đá hóa thạch` chưa có tọa độ theo `OD-MAP-11`, tạm chưa vẽ trên bản đồ.)*

---

## 4. Quy ước cấu trúc dữ liệu & Asset (Chuẩn cho cả 2 người)

### 4.1. Thư mục ảnh offline (`assets/map/checkpoints/`)

```text
assets/map/checkpoints/
  khu-ho-mac/
    thumb.webp      # 80×80 px (cắt vuông 1:1, ~4–6 KB) — dùng cho marker pin trên bản đồ
    01.webp         # rộng 640 px (tỷ lệ ~16:10, ~25–35 KB) — ảnh 1 của carousel (lấy từ QR)
    02.webp         # rộng 640 px (~25–35 KB) — ảnh 2 của carousel (tùy chọn)
    03.webp         # rộng 640 px (~25–35 KB) — ảnh 3 của carousel (tùy chọn, tối đa 3–4 ảnh/điểm)
  dong-nguoi-xua/
    thumb.webp
    01.webp
    ...
  rung-nguyen-sinh-cay-dang/
    thumb.webp
    01.webp
    ...
```

- **Lý do đặt dưới `assets/map/checkpoints/`:** `vite.config.ts` (`parkMapAssets()`) đã tự động chép toàn bộ `assets/map/**` sang `dist/assets/map/**` (URL `/assets/map/checkpoints/<slug>/...` tránh rewrite SPA của `vercel.json`). Chỉ cần bổ sung `.webp` vào `globPatterns` của `assets/map/**` trong `vite.config.ts` để toàn bộ ảnh vào precache offline.
- **Ngân sách dung lượng:** Mỗi điểm giữ tối đa 3 ảnh carousel (~80–100 KB/điểm) → cả 15 điểm chỉ tốn ~1,2–1,5 MB, giữ tổng precache gọn và cài nhanh.

### 4.2. Schema nội dung song ngữ tĩnh (`src/shared/map/checkpointDetails.ts`)

Mọi trường văn bản bắt buộc có đủ 2 khóa `{ vi, en }`, kiểm tra bằng Zod khi chạy test để không bao giờ bị sót bản dịch:

```ts
export type BilingualText = { vi: string; en: string };

export type CheckpointDetail = {
  /** Nhãn phân loại ngắn ở đầu sheet, VD: { vi: 'THAM QUAN · ĐIỂM DỪNG CHÂN', en: 'SIGHTSEEING · REST HUB' } */
  category?: BilingualText;
  /** Giờ mở cửa / ghi chú ngắn ngay dưới tên, VD: { vi: 'Mở cửa 07:00 – 18:00', en: 'Open 07:00 – 18:00' } */
  hours?: BilingualText;
  /** Các chip hoạt động/đặc trưng ngắn (tối đa 4 chip) */
  tags?: readonly BilingualText[];
  /** Đường dẫn ảnh đại diện vuông cho marker pin (`/assets/map/checkpoints/<slug>/thumb.webp`) */
  thumbnail?: string;
  /** Danh sách đường dẫn ảnh carousel (`/assets/map/checkpoints/<slug>/01.webp`, ...) */
  images?: readonly string[];
  /** Các đoạn mô tả chi tiết (1–3 đoạn ngắn) */
  paragraphs: readonly BilingualText[];
  /** Lưới thông tin nhanh 2×2 (trường nào không có thì bỏ qua, UI tự ẩn) */
  facts?: {
    bestTime?: BilingualText;
    difficulty?: BilingualText;
    ticket?: BilingualText;
    facilities?: BilingualText;
  };
};

// Map theo checkpointId của spec-Map §5.3 (điểm chưa điền thì chưa có khóa → UI hiển thị chế độ gọn cơ bản)
export const CHECKPOINT_DETAILS: Readonly<Record<string, CheckpointDetail>> = { ... };
```

### 4.3. Ràng buộc kỹ thuật bắt buộc tuân thủ
- **`tokens.lint.test.ts`:** Không viết literal màu (`#hex`, `rgb(`, `hsl(`) hay `px` khác `0` trong bất kỳ file `.css`/`.tsx` nào ngoài `src/shared/ui/tokens.css`.
- **`architecture.test.ts`:** `src/shared/map/` tuyệt đối không import từ `src/modules/*` hoặc `src/app/*`; chỉ export qua `src/shared/map/index.ts`.
- **Workbox precache (`vite.config.ts`):** Không đặt tên icon trong `assets/icons/` bắt đầu bằng `icon-` (vì `globIgnores` đang bỏ `assets/icon-*.png`); mở rộng `assets/map/**/*.{pmtiles,pbf,json,webp}` để precache ảnh điểm dừng offline.

---

## 5. Danh sách Task Refactor chi tiết

### Phase A — Tài liệu & Spec Baseline (Owner)

- [x] **R01** Cập nhật canonical spec [docs/spec/spec-Map.md](../../docs/spec/spec-Map.md) lên v1.2 (`US-MAP-01..03`, `FR-MAP-003/006/008`, `MSG-MAP-015`, `SC-MAP-002/006`, `OD-MAP-12..15`).
- [x] **R02** Đồng bộ tài liệu dẫn xuất: [docs/function list/function-list-Map.md](../../docs/function%20list/function-list-Map.md) v1.2, [docs/design/design-system.md](../../docs/design/design-system.md) §7 và [specs/015-park-map/spec.md](spec.md).
- [x] **R03** Lập kế hoạch refactor & hướng dẫn bàn giao cho nhóm tại `specs/015-park-map/refactor-plan.md` (file này).

---

### Phase B — Bong bóng bản đồ: Icon mới & Cơ chế mờ tại chỗ (Owner)

> **Điều kiện trước khi bắt đầu:** Chốt câu hỏi **Q1** (1 chạm mở ngay vs 2 chạm khi mờ).

- [x] **R04** Xử lý file mẫu `C:\Users\win11\Downloads\icon map.png` (`2048×2048`, 8,93 MB): cắt sát vòng tròn `(170, 170, 1708×1708)` loại nền thừa & watermark góc, thu nhỏ về `160×160 px` nền trong suốt (~15–45 KB), lưu vào `assets/icons/map-bubble-icon.png`.
  - *Done:* File < 50 KB, hiển thị sắc nét 3x, không trùng tiền tố `icon-*.png`, không trùng tên gốc `map-bubble.svg`.
- [x] **R05** Cập nhật [src/shared/ui/tokens.css](../../src/shared/ui/tokens.css): thêm token độ mờ & bóng cho trạng thái nghỉ của bong bóng (VD: `--map-bubble-idle-opacity`, `--map-bubble-idle-shadow`), bỏ token `--map-bubble-peek-offset` nếu không còn dùng.
- [x] **R06** Refactor [src/app/map/MapBubble.tsx](../../src/app/map/MapBubble.tsx) và [src/app/map/MapBubble.module.css](../../src/app/map/MapBubble.module.css):
  - Thay `<TintIcon name="map-bubble" />` bằng `<img src={mapBubbleIconUrl} alt="" aria-hidden="true" draggable={false} />` phủ trọn hình tròn, bỏ nền/viền CSS cũ, giữ nguyên `.badge` và `:focus-visible`.
  - Đổi trạng thái sau 3 giây (`data-idle` thay cho `data-peek` dịch `translateX(±50%)`): bong bóng đứng yên trong mép và giảm `opacity` + bóng mờ nhẹ; tương tác chạm/kéo lập tức sáng rõ `opacity: 1`.
  - Áp dụng quy tắc chạm đã chốt ở **Q1**.
- [x] **R07** Cập nhật unit test [src/app/map/MapBubble.test.tsx](../../src/app/map/MapBubble.test.tsx) khớp trạng thái mờ tại chỗ & quy tắc chạm mới.

---

### Phase C — Khung bản đồ không khoảng trắng, Độ nét & Thanh chọn nhanh Checkpoint (Owner)

- [x] **R08** Sửa [src/shared/map/bounds.ts](../../src/shared/map/bounds.ts) và [src/app/map/MapCanvas.tsx](../../src/app/map/MapCanvas.tsx):
  - Khai báo `TILE_COVERAGE_BOUNDS` (`[[105.46875, 19.97335], [105.8203125, 20.63278]]`) trùng rìa tile thực tế của `cuc-phuong.pmtiles`.
  - Kẹp `overviewMaxBounds()` nằm gọn trong `TILE_COVERAGE_BOUNDS` và tinh chỉnh khung `fitPark()` + padding để trên màn điện thoại dọc (`390×844`, `375×667`, `412×915`) **không lộ 1px khoảng trắng nào ở cả 4 mép** mà vẫn thấy đủ Vườn và 15 điểm dừng.
  - Hạ `PARK_MAX_ZOOM` từ `18` xuống `16.5`.
  - Bổ sung hàm `flyToPoint(position, bottomOffsetPx?)` trên `MapCanvasHandle` để khi chọn 1 checkpoint, bản đồ zoom tới điểm và **đẩy tâm lên nửa trên màn hình** (tránh bị Bottom Sheet che khuất marker).
  - Cập nhật unit test [src/shared/map/boundsAndDistance.test.ts](../../src/shared/map/boundsAndDistance.test.ts).
- [x] **R09** Nâng độ nét & thẩm mỹ trong [assets/map/style.json](../../assets/map/style.json):
  - Tăng độ tương phản màu nền đất, rừng (`#cde0bc`–`#d5e5c6`), ranh giới VQG nét đứt xanh đậm, đường mòn nét đứt nâu rõ hơn, tăng độ dày đường chính/phụ ở zoom 10–15.
  - Nâng cỡ chữ tên đường/địa danh (`12–13px`), chuyển sang màu đậm `#1c2922` với `text-halo-width` sắc nét hơn.
  - Xác nhận style hợp lệ (0 URL ngoài, qua `validateStyleMin`).
- [x] **R10** Thiết kế lại phần đầu màn bản đồ trong [src/app/map/MapOverlay.tsx](../../src/app/map/MapOverlay.tsx) và [src/app/map/MapOverlay.module.css](../../src/app/map/MapOverlay.module.css):
  - Chuyển thanh trạng thái GPS thành **viên thuốc nổi (`floating pill`)** bo tròn nằm đè gọn trên mép trên bản đồ (như mockup ảnh 1–2), vẫn giữ đầy đủ thông báo `MSG-MAP-005`…`010` và nút `"Bật vị trí"`.
  - Thêm component mới **`src/app/map/MapCheckpointBar.tsx`** (+ CSS module): thanh cuộn ngang (`overflow-x: auto`, ẩn scrollbar, `scroll-snap` mượt) ngay dưới thanh GPS, gồm chip `"Tất cả"` / `"All"` (bấm về Toàn cảnh + đóng sheet) và 15 chip điểm dừng theo ngôn ngữ hiện hành (bấm chip nào → chip sáng active + `flyToPoint` zoom vào điểm đó + mở Bottom Sheet).
  - Bổ sung copy `MSG-MAP-015` vào [src/app/map/i18n.ts](../../src/app/map/i18n.ts).

---

### Phase D — Marker ảnh thật, Bottom Sheet chi tiết & Làm mẫu 3 điểm dừng (Owner)

- [x] **R11** Tạo file lõi dữ liệu **`src/shared/map/checkpointDetails.ts`** (export qua `src/shared/map/index.ts`) và unit test **`src/shared/map/checkpointDetails.test.ts`**:
  - Định nghĩa Zod schema chặt cho `CheckpointDetail` (bắt buộc `{ vi, en }` không rỗng cho mọi trường văn bản, kiểm tra mọi key đều tồn tại trong `PARK_CHECKPOINTS`).
  - Viết hàm helper `getCheckpointDetail(checkpointId)` trả về `CheckpointDetail | undefined`.
- [x] **R12** Chuẩn bị ảnh QR & điền nội dung mẫu cho **3 điểm dừng đầu tiên** *(đã điền đủ nội dung song ngữ VI/EN; chờ ảnh QR `.webp` đặt vào `assets/map/checkpoints/<slug>/` rồi mở chú thích 2 dòng `thumbnail`/`images`)*:
  1. `khu-ho-mac` — **Khu hồ Mạc / Mac Lake Area** (`b0519e7e-a67d-4761-bc25-7f33f588d2f6`)
  2. `dong-nguoi-xua` — **Động Người Xưa / Prehistoric Man Cave** (`9e7d1a73-50a9-4fc9-9125-880c7700a29c`)
  3. `rung-nguyen-sinh-cay-dang` — **Rừng nguyên sinh cây Đăng / Dang Tree Primary Forest** (`c6927bf4-9d1e-4de3-9317-19c91d6a7cd6`)
  - Nén ảnh QR của từng điểm thành `thumb.webp` (`80×80`) và `01.webp`..`03.webp` (`640px` rộng) đặt vào `assets/map/checkpoints/<slug>/`.
  - Điền đủ mô tả song ngữ VI/EN, `category`, `hours`, `tags`, `paragraphs`, `facts` vào `src/shared/map/checkpointDetails.ts`.
- [x] **R13** Cập nhật [vite.config.ts](../../vite.config.ts): mở rộng `globPatterns` của Park Map thành `'assets/map/**/*.{pmtiles,pbf,json,webp}'` để toàn bộ ảnh marker & carousel được precache offline 100%; kiểm tra tổng kích thước precache.
- [x] **R14** Refactor [src/app/map/MapPointMarker.tsx](../../src/app/map/MapPointMarker.tsx) và CSS tương ứng:
  - Khi điểm có `detail?.thumbnail`: hiển thị **pin giọt nước chứa ảnh đại diện** (`loading="lazy"`, `decoding="async"`); khi đang được chọn (`selected`) hiển thị nổi bật dạng thẻ ảnh bo góc + chấm sáng phía dưới (giống ảnh 3).
  - Khi điểm chưa có `thumbnail`: fallback sạch về chấm tròn icon lá như cũ (không vỡ ảnh).
  - Khi điểm đã quét QR (`visited`): viền xanh nổi + huy hiệu dấu tích nhỏ ở góc pin + quầng sáng; vẫn chạy sóng 1 lần (`pulse`) cho điểm mới quét đầu tiên (`BR-MAP-04`, tôn trọng `data-motion='reduced'`).
- [x] **R15** Refactor [src/app/map/MapPointCard.tsx](../../src/app/map/MapPointCard.tsx) thành **Bottom Sheet chi tiết** (giống ảnh 3) + cập nhật [src/app/map/MapPointCard.test.tsx](../../src/app/map/MapPointCard.test.tsx) và [src/app/map/MapOverlay.test.tsx](../../src/app/map/MapOverlay.test.tsx):
  - Header cố định: thanh kéo (grab handle), nhãn `category` (nếu có), badge trạng thái `"Đã quét QR"` / `"Chưa quét"` + khoảng cách GPS (nếu bật), nút đóng `×`.
  - Nội dung cuộn dọc mượt (`max-height` ~60–65% viewport):
    - Tên điểm dừng (VI/EN) + dòng `hours` (nếu có).
    - Dải chip `tags` (nếu có).
    - Carousel ảnh lướt ngang (`scroll-snap-type: x mandatory`) kèm huy hiệu đếm `1/N` góc trên trái ảnh (nếu có `images`).
    - Các đoạn mô tả `paragraphs` (nếu có).
    - Lưới 2×2 thẻ thông tin nhanh `facts` (`bestTime`, `difficulty`, `ticket`, `facilities` — tái sử dụng icon sẵn có `clock`, `hiker`, `document`, `home` hoặc tương đương từ `assets/icons/`; trường nào không có thì không render).
  - Với 12 điểm chưa điền `CHECKPOINT_DETAILS`: Bottom Sheet tự thu gọn sạch đẹp chỉ hiện Tên + Trạng thái quét + Khoảng cách (không khoảng trống thừa).

---

### Phase E — Mở rộng 12 điểm dừng còn lại (Teammate follow theo mẫu)

> Chỉ cần thao tác trên **2 nơi duy nhất**: thư mục `assets/map/checkpoints/<slug>/` và file `src/shared/map/checkpointDetails.ts`. Không cần sửa bất kỳ component UI nào.

- [x] **R16** Nhóm 1 — Khu Trụ sở & Bảo tồn (5 điểm): `trung-tam-du-khach`, `bao-tang-cuc-phuong`, `trung-tam-bao-ton-rua`, `cuu-ho-linh-truong`, `thu-an-thit-va-te-te`.
- [x] **R17** Nhóm 2 — Khu trung tâm Bống & Cổ thụ (4 điểm): `trung-tam-bong`, `vuon-thuc-vat`, `cay-cho-ngan-nam`, `cay-sau-co-thu`.
- [x] **R18** Nhóm 3 — Đỉnh, Hang & Bản Mường (3 điểm): `dinh-may-bac`, `dong-son-cung`, `ban-khanh`.

#### Hướng dẫn từng bước cho bạn cùng nhóm (Playbook)
1. Chọn điểm dừng trong bảng §3.2, lấy đúng **`slug`** và **`checkpointId`**.
2. Lấy 1–3 ảnh từ các QR của điểm dừng đó, cắt nén sang `.webp`:
   - `assets/map/checkpoints/<slug>/thumb.webp` — vuông `80×80 px` (≤ 10 KB).
   - `assets/map/checkpoints/<slug>/01.webp`, `02.webp`, `03.webp` — rộng `640 px` (≤ 40 KB/ảnh).
3. Mở `src/shared/map/checkpointDetails.ts`, sao chép nguyên khối của 1 trong 3 điểm mẫu (`khu-ho-mac`, `dong-nguoi-xua`, hoặc `rung-nguyen-sinh-cay-dang`), đổi key thành `checkpointId` mới và điền nội dung song ngữ `{ vi, en }`.
4. Chạy kiểm tra tự động ngay tại máy:
   ```powershell
   npm run typecheck
   npm run lint
   npx vitest run src/shared/map/checkpointDetails.test.ts
   ```
   Test sẽ tự động báo lỗi nếu: sai `checkpointId`, thiếu bản dịch `vi`/`en`, hoặc đường dẫn file ảnh `.webp` chưa tồn tại trong `assets/map/checkpoints/`.

---

### Phase F — Kiểm thử tổng thể & Nghiệm thu (Owner)

- [x] **R19** Cập nhật E2E [e2e/park-map.spec.ts](../../e2e/park-map.spec.ts):
  - Kiểm tra bong bóng icon mới + trạng thái mờ tại chỗ sau 3s (không núp mép).
  - Kiểm tra khung Toàn cảnh trên viewport điện thoại dọc (`390×844`) không có khoảng trắng ngoài tile.
  - Kiểm tra bấm chip trên thanh cuộn ngang phóng tới điểm dừng và mở Bottom Sheet đúng ngôn ngữ `vi` / `en`.
  - Kiểm tra chế độ offline (`context.setOffline(true)`): ảnh marker + ảnh carousel của 3 điểm mẫu tải từ Service Worker với `0` request ra ngoài.
- [ ] **R20** Chạy đầy đủ cổng CI cục bộ: `npm run ci` (`typecheck`, `lint` token, `vitest`, `vite build`) và `npx playwright test e2e/park-map.spec.ts`.
- [ ] **R21** Kiểm tra thực tế trên điện thoại (hoặc DevTools Mobile 390×844 + chế độ Offline) cho cả tiếng Việt & tiếng Anh; cập nhật báo cáo xác nhận trong `specs/015-park-map/validation-report.md`.
