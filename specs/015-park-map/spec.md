# Feature Specification: Bản đồ VQG Cúc Phương (Park Map)

**Feature Branch**: `015-park-map` | **Created**: 2026-12-11 | **Updated**: 2026-12-20 (v1.6 Hybrid toàn Việt Nam + popup Mila hỏi bật vị trí lần đầu + bỏ thanh GPS cố định & hướng dẫn bật quyền theo thiết bị — OD-MAP-24…27) | **Status**: Implemented (v1.6 — merged to `main` via PR #121–#126)
**Input**: [spec-Map.md](../../docs/spec/spec-Map.md) v1.6, [change-brief-CHG-MAP-2026-12-11-01.md](change-brief-CHG-MAP-2026-12-11-01.md)

## User Scenarios & Testing

### User Story 1 — Bong bóng kéo thả & tự mờ nhẹ tại chỗ (Priority: P1) 🎯 MVP
- **Nguồn:** `spec-Map` US-MAP-01 (`FR-MAP-001`…`004`, `BR-MAP-05`, `SC-MAP-002`, `OD-MAP-12`).
- **Hành vi:** Bong bóng tròn dùng ảnh `assets/icons/map-bubble-icon.png` nổi cố định trên các màn du khách M01/M02, kéo thả 1 ngón trong vùng giữa AppBar và TabBar, thả tay hút vào mép trái/phải gần nhất và nhớ vị trí trên trình duyệt; không có thao tác kéo để tắt. Sau 3s không tương tác đứng nguyên vị trí ở mép và mờ nhẹ tại chỗ (`opacity` giảm + bóng mờ, không trượt núp nửa ra khỏi mép); tương tác (chạm hoặc kéo) làm bong bóng sáng rõ lại ngay. Ẩn ở `/admin/*`, `LanguageGate`, `MascotIntro`, camera quét QR (`/scan` và scanner trên `/trip`), và khi có `Dialog` mở.
- **Kiểm chứng độc lập:** Test kéo/hút mép/nhớ vị trí, timer 3s mờ tại chỗ (không dịch `translateX` ra khỏi màn hình), bàn phím, và ẩn theo đủ 5 ngữ cảnh mà không cần mở WebGL map.

### User Story 2 — Bản đồ VQG Cúc Phương toàn màn hình (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-02 (`FR-MAP-005`…`007`, `OD-MAP-13`, `OD-MAP-14`, `OD-MAP-24`).
- **Hành vi:** Chạm mở nạp lazy màn bản đồ vector phủ toàn màn hình, giữ nguyên trạng thái màn cũ; đóng bằng nút Đóng, `Esc` hoặc nút Back thiết bị. Online nạp nền OpenFreeMap `liberty` phủ toàn Việt Nam (`maxBounds` Việt Nam, `maxZoom` 18,5, xoay tự do); offline (hoặc nguồn ngoài lỗi/quá giờ) tự fallback về `cuc-phuong.pmtiles` kẹp gọn khung Vườn không thừa khoảng trắng mép và nâng độ nét/tương phản màu, chữ, bật lớp `landcover`/`pois`; hỗ trợ kéo 1 ngón, zoom/xoay 2 ngón, chạm 2 lần phóng to; không có nút `+/-`; có thanh GPS nổi, thanh cuộn ngang chọn nhanh điểm dừng (chạm là phóng tới điểm và mở thẻ chi tiết), và 3 nút La bàn (chỉ hiện khi `bearing ≠ 0`), Vị trí của tôi, Toàn cảnh; nhãn VI/EN theo ngôn ngữ hiện hành; hiện nguồn OpenFreeMap/OSM theo chế độ.
- **Kiểm chứng độc lập:** Mở/đóng bản đồ bằng nút và nút Back, kiểm tra không thừa khoảng trắng mép, thanh chọn nhanh phóng đúng điểm, không có `+/-`, La bàn/Toàn cảnh/nguồn OSM và fallback khi WebGL lỗi (`MSG-MAP-014`).

### User Story 3 — 17 điểm dừng tĩnh, thẻ chi tiết song ngữ & hiệu ứng 1 lần ở QR đầu tiên (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-03 (`FR-MAP-008`…`010`, `BR-MAP-01`, `BR-MAP-03`, `BR-MAP-04`, `SC-MAP-003`, `SC-MAP-006`, `OD-MAP-15`).
- **Hành vi:** Hiển thị cố định các điểm dừng tĩnh có tọa độ trong 17 điểm của `spec-Map.md` §5.3 dạng marker pin ảnh đại diện gắn tĩnh từ QR (cùng khung pin khi đang tải hoặc chưa có ảnh, ảnh lưu trên máy — OD-MAP-20) + nhãn tên VI/EN, không số thứ tự. Đọc `PlaySession` (`DANG_DIEN_RA`) và `CheckpointVisit` từ M02 (read-only), khớp chính xác theo `checkpointId` của `CheckpointVisit` (OD-MAP-10). Điểm đã quét sáng + dấu tích + quầng sáng. Lần đầu mỗi điểm dừng có lượt ghé (QR bất kỳ đầu tiên): bong bóng hiện chấm báo nhỏ; mở bản đồ chấm báo tắt và điểm đó chạy sóng 2–3 nhịp (1 lần duy nhất; tắt khi giảm chuyển động). QR thứ 2+ của cùng điểm dừng không bật chấm báo, chỉ chạy lại sóng (OD-MAP-21). Điểm ngoài tuyến quét trong chuyến cũng sáng và có hiệu ứng, không tạo lượt ghé (OD-MAP-22). Điểm quét gần nhất có màu và chú thích riêng (OD-MAP-23). Chạm vào điểm (hoặc chọn trên thanh cuộn ngang) phóng tới điểm và mở bottom sheet chi tiết hiện tên, `"Đã quét QR"` / `"Chưa quét"` (không ghi "đã đến"), khoảng cách ước tính nếu GPS bật, kèm thư viện ảnh QR gắn tĩnh, chip tiện ích, mô tả và lưới thông tin nhanh 2×2 song ngữ VI/EN cho các điểm đã cấu hình (làm mẫu trước 3 điểm: Khu hồ Mạc, Động Người Xưa, Rừng nguyên sinh cây Đăng); không mở màn thuyết minh live M02.
- **Kiểm chứng độc lập:** Quét QR #1 vs QR #2 của cùng checkpoint và kiểm tra trạng thái chấm báo + sóng + bottom sheet song ngữ VI/EN cho 3 điểm mẫu và điểm chưa có mô tả chi tiết.

### User Story 4 — Định vị GPS cục bộ (Priority: P2)
- **Nguồn:** `spec-Map` US-MAP-04 (`FR-MAP-011`, `FR-MAP-012`, `BR-MAP-02`, `SC-MAP-004`, `OD-MAP-25`, `OD-MAP-26`, `OD-MAP-27`).
- **Hành vi:** Mở bản đồ lần đầu khi chưa có quyền `granted` hiện hộp thoại Mila hỏi bật vị trí 1 lần cho cả quét trong app và quét tự do (`/q/...`); bỏ hẳn thanh GPS cố định ở trạng thái tắt/bật bình thường; tự bật nếu đã `granted`; tự dự phòng độ chính xác tiêu chuẩn khi timeout trong nhà; khi online bay tới vị trí hiện tại trên toàn Việt Nam; khi offline ngoài Vườn giữ khung Vườn và hiện thẻ gọn đóng được; khi bị từ chối quyền hiện nút Thử lại + hướng dẫn theo thiết bị (iOS Safari / In-App / Android); dừng `watchPosition` khi đóng bản đồ hoặc ẩn trang; không lưu/gửi tọa độ.
- **Kiểm chứng độc lập:** Giả lập `setGeolocation` (trong Vườn, Hà Nội ngoài Vườn, từ chối quyền) và xác nhận `clearWatch` + zero-storage.

### User Story 5 — 100% Offline & không chậm trang đầu (Priority: P1)
- **Nguồn:** `spec-Map` US-MAP-05 (`FR-MAP-013`, `SC-MAP-001`, `SC-MAP-005`, `OD-MAP-24`).
- **Hành vi:** Đóng gói file `cuc-phuong.pmtiles`, glyphs tiếng Việt, `style.json` dưới `/assets/map/` và chunk lazy `assets/map-*.js` vào Workbox precache ngay từ lần mở đầu cho mọi khách. Khi có mạng nạp nền OpenFreeMap `liberty` toàn Việt Nam với cơ chế fallback an toàn; khi mất mạng đọc PMTiles từ bộ nhớ (Blob `FileSource`) chạy 100% offline với 0 request domain ngoài; giữ điểm Lighthouse Mobile ≥ 94–97 và CLS = 0.
- **Kiểm chứng độc lập:** Bật `context.setOffline(true)` sau lần tải đầu, mở bản đồ xác nhận 0 request ngoài và kiểm tra tách chunk lazy trong `dist/`.

## Edge Cases

- Quét liên tiếp nhiều điểm dừng mới (A, B) trước khi mở bản đồ → tất cả điểm chưa xem cùng chạy sóng 1 lần khi mở bản đồ rồi được đánh dấu `seen`.
- Phiên tự đóng sau 24 giờ (`BR-M02-022`) khi đang mở bản đồ → mọi điểm trở về trạng thái thường, không báo lỗi.
- Thiết bị không hỗ trợ WebGL hoặc lỗi đọc PMTiles → hiện `MSG-MAP-014` trong overlay kèm nút Đóng, không crash trang chính.
- `localStorage` bị khóa/đầy → vị trí bong bóng và tập `seen` rơi về bộ nhớ tạm trong phiên trang mà không lỗi.

## Requirements & Traceability

- Functional Requirements: `FR-MAP-001`…`FR-MAP-013` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.1).
- Business Rules: `BR-MAP-01`…`BR-MAP-05` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.2).
- Message Catalog: `MSG-MAP-001`…`MSG-MAP-025` ([spec-Map.md](../../docs/spec/spec-Map.md) §5.4).
- Success Criteria: `SC-MAP-001`…`SC-MAP-006` ([spec-Map.md](../../docs/spec/spec-Map.md) §6).
- Open Data: danh sách 17 điểm dừng (`checkpointId`, tên VI/EN, lat, lng) tại `spec-Map.md` §5.3; 2 điểm còn `[NEEDS CLARIFICATION]` tọa độ (OD-MAP-11)
