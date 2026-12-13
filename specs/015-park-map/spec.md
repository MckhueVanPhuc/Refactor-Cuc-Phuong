# Feature Specification: Bản đồ VQG Cúc Phương (Park Map)

**Feature Branch**: `015-park-map` | **Created**: 2026-12-11 | **Status**: Ready for implementation (Change Brief APPROVED 2026-12-11; 2 mục đầu vào đã xong 2026-12-13: danh sách 17 điểm dừng ở `spec-Map.md` §5.3 và cài `maplibre-gl` 6.20.0, `pmtiles` 4.5.0)
**Input**: [spec-Map.md](../../docs/spec/spec-Map.md) v1.0, [change-brief-CHG-MAP-2026-12-11-01.md](change-brief-CHG-MAP-2026-12-11-01.md)

## User Scenarios & Testing

### User Story 1 — Bong bóng kéo thả lấp ló & 2 chạm (Priority: P1) 🎯 MVP
- **Nguồn:** `spec-Map` US-MAP-01 (`FR-MAP-001`…`004`, `BR-MAP-05`, `SC-MAP-002`).
- **Hành vi:** Bong bóng tròn icon bản đồ nổi cố định trên các màn du khách M01/M02, kéo thả 1 ngón trong vùng giữa AppBar và TabBar, thả tay hút vào mép trái/phải gần nhất và nhớ vị trí trên trình duyệt; không có thao tác kéo để tắt. Sau 3s không tương tác tự thu lộ một nửa (lấp ló); khi đang lấp ló: chạm 1 (`< 8 px`) hiện đầy đủ + reset 3s, chạm 2 mới mở bản đồ; kéo ngay từ trạng thái lấp ló thì mở rộng và di chuyển theo tay. Ẩn ở `/admin/*`, `LanguageGate`, `MascotIntro`, camera quét QR (`/scan` và scanner trên `/trip`), và khi có `Dialog` mở.
- **Kiểm chứng độc lập:** Test kéo/hút mép/nhớ vị trí, timer 3s + 2 chạm, bàn phím, và ẩn theo đủ 5 ngữ cảnh mà không cần mở WebGL map.

### User Story 2 — Bản đồ VQG Cúc Phương toàn màn hình (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-02 (`FR-MAP-005`…`007`).
- **Hành vi:** Chạm mở nạp lazy màn bản đồ vector phủ toàn màn hình, giữ nguyên trạng thái màn cũ; đóng bằng nút Đóng, `Esc` hoặc nút Back thiết bị. Khóa khung kéo trong `maxBounds` vùng VQG Cúc Phương; hỗ trợ kéo 1 ngón, zoom/xoay 2 ngón, chạm 2 lần phóng to; không có nút `+/-`; có 3 nút La bàn (chỉ hiện khi `bearing ≠ 0`), Vị trí của tôi, Toàn cảnh; nhãn VI/EN theo ngôn ngữ hiện hành; hiện `"© OpenStreetMap"`.
- **Kiểm chứng độc lập:** Mở/đóng bản đồ bằng nút và nút Back, kiểm tra không có `+/-`, kiểm tra La bàn/Toàn cảnh/nguồn OSM và fallback khi WebGL lỗi (`MSG-MAP-014`).

### User Story 3 — 17 điểm dừng tĩnh & hiệu ứng 1 lần ở QR đầu tiên (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-03 (`FR-MAP-008`…`010`, `BR-MAP-01`, `BR-MAP-03`, `BR-MAP-04`, `SC-MAP-003`).
- **Hành vi:** Hiển thị cố định các điểm dừng tĩnh có tọa độ trong 17 điểm của `spec-Map.md` §5.3 (icon lá + nhãn tên VI/EN, không số thứ tự). Đọc `PlaySession` (`DANG_DIEN_RA`) và `CheckpointVisit` từ M02 (read-only), khớp chính xác theo `checkpointId` của `CheckpointVisit` (OD-MAP-10; đổi tên điểm dừng ở M03 không làm mất khớp). Điểm đã quét sáng + dấu tích + quầng sáng. Lần đầu mỗi điểm dừng có lượt ghé (QR bất kỳ đầu tiên): bong bóng hiện chấm báo nhỏ; mở bản đồ chấm báo tắt và điểm đó chạy sóng 2–3 nhịp (1 lần duy nhất; tắt khi giảm chuyển động). QR thứ 2+ của cùng điểm dừng không kích hoạt lại. Chạm vào điểm mở thẻ nhỏ ở đáy hiện tên, `"Đã quét QR"` / `"Chưa quét"` (không ghi "đã đến"), khoảng cách ước tính nếu GPS bật, không có nút mở bài thuyết minh.
- **Kiểm chứng độc lập:** Quét QR #1 vs QR #2 của cùng checkpoint và kiểm tra trạng thái chấm báo + sóng + thẻ điểm dừng.

### User Story 4 — Định vị GPS cục bộ (Priority: P2)
- **Nguồn:** `spec-Map` US-MAP-04 (`FR-MAP-011`, `FR-MAP-012`, `BR-MAP-02`, `SC-MAP-004`).
- **Hành vi:** Mặc định tắt (`MSG-MAP-005`); chỉ xin quyền khi du khách bấm bật; vẽ chấm xanh + vòng sai số khi trong vùng Vườn; nếu ở ngoài vùng VQG Cúc Phương thì giữ khung Vườn và báo `MSG-MAP-008`; xử lý đủ 3 lỗi GPS (`MSG-MAP-009`, `MSG-MAP-010`); dừng `watchPosition` ngay khi đóng bản đồ hoặc ẩn trang; không lưu/gửi tọa độ.
- **Kiểm chứng độc lập:** Giả lập `setGeolocation` (trong Vườn, Hà Nội ngoài Vườn, từ chối quyền) và xác nhận `clearWatch` + zero-storage.

### User Story 5 — 100% Offline & không chậm trang đầu (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-05 (`FR-MAP-013`, `SC-MAP-001`, `SC-MAP-005`).
- **Hành vi:** Đóng gói file `cuc-phuong.pmtiles`, glyphs tiếng Việt, `style.json` dưới `/assets/map/` và chunk lazy `assets/map-*.js` vào Workbox precache ngay từ lần mở đầu cho mọi khách. Đọc PMTiles từ bộ nhớ (Blob `FileSource`) để chạy 100% offline không gọi domain ngoài; giữ điểm Lighthouse Mobile ≥ 94–97 và CLS = 0.
- **Kiểm chứng độc lập:** Bật `context.setOffline(true)` sau lần tải đầu, mở bản đồ xác nhận 0 request ngoài và kiểm tra tách chunk lazy trong `dist/`.

## Edge Cases

- Quét liên tiếp nhiều điểm dừng mới (A, B) trước khi mở bản đồ → tất cả điểm chưa xem cùng chạy sóng 1 lần khi mở bản đồ rồi được đánh dấu `seen`.
- Phiên tự đóng sau 24 giờ (`BR-M02-022`) khi đang mở bản đồ → mọi điểm trở về trạng thái thường, không báo lỗi.
- Thiết bị không hỗ trợ WebGL hoặc lỗi đọc PMTiles → hiện `MSG-MAP-014` trong overlay kèm nút Đóng, không crash trang chính.
- `localStorage` bị khóa/đầy → vị trí bong bóng và tập `seen` rơi về bộ nhớ tạm trong phiên trang mà không lỗi.

## Requirements & Traceability

- Functional Requirements: `FR-MAP-001`…`FR-MAP-013` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.1).
- Business Rules: `BR-MAP-01`…`BR-MAP-05` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.2).
- Message Catalog: `MSG-MAP-001`…`MSG-MAP-014` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.4).
- Success Criteria: `SC-MAP-001`…`SC-MAP-005` ([spec-Map.md](../../docs/spec/spec-Map.md) §6).
- Open Data: danh sách 17 điểm dừng (`checkpointId`, tên VI/EN, lat, lng) tại `spec-Map.md` §5.3; 2 điểm còn `[NEEDS CLARIFICATION]` tọa độ (OD-MAP-11)
