# Change Brief CHG-UX-2026-12-26-01 — Yên lặng trong chuyến đi, khoảnh khắc quét mã, nút "Đi tiếp"

| Trường | Nội dung |
|---|---|
| Change ID | CHG-UX-2026-12-26-01 |
| Trạng thái | **APPROVED** (2026-12-26). Được sửa spec-M01 lên v3.9, spec-M02 lên v3.9, đồng bộ tài liệu dẫn xuất và code theo §4 |
| Người đề xuất | Agent (đánh giá UX/UI theo yêu cầu của chủ dự án); chủ dự án chọn bốn mục |
| Người duyệt | Chủ dự án (chat 2026-12-26: "tôi duyệt những thay đổi sau, bạn sẽ triển khai luôn để sửa") |
| Ngày duyệt | 2026-12-26 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.8 → v3.9: FR-M01-016, BR-M01-018, SC-M01-012) và [spec-M02](../../docs/spec/spec-M02.md) (v3.8 → v3.9: BR-M02-021, BR-M02-027, BR-M02-028, SC-M02-020); hình thức trong [design-system](../../docs/design/design-system.md). **Chỉ frontend. Không đổi contract, không đổi dữ liệu, không cần migration** |
| Liên quan | Thay D1, D2 của CHG-MUSIC-2026-12-07-01 trong phạm vi chuyến đi; bổ sung S1 của CHG-AUDIO-2026-12-07-02 |

## 1. Source

Chủ dự án, chat 2026-12-26, duyệt bốn thay đổi:

1. Tắt nhạc trong chuyến đi.
2. Dấu lá "đóng" lên tên điểm trong khoảng nửa giây.
3. Tiếng "ting" cao dần theo số điểm đã quét, điểm cuối ngân trọn hợp âm.
4. Khi còn điểm chưa quét, nút nổi bật của câu hỏi kết thúc chuyến là "Đi tiếp" thay cho "Kết thúc".

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| Nhạc nền phát trên mọi màn M01/M02 | Nhạc chỉ phát ở màn M01 khi **không** có chuyến đang chạy, và ở màn kết quả chuyến đi |
| Lượt ghé mới: lời xác nhận của Mila hoặc toast | Thêm dấu lá đóng lên viên tên điểm ở đầu trang nội dung |
| Mọi lượt quét đúng cùng một tiếng "ting" | Lượt ghé mới: cao độ tăng theo số điểm đã quét; lượt làm đủ mọi điểm: hợp âm ngân |
| Hộp thoại kết thúc chuyến luôn tô đậm "Kết thúc" | Còn điểm chưa quét: tô đậm "Đi tiếp"; quét đủ: tô đậm "Kết thúc" như cũ |

## 3. Quyết định

| # | Quyết định |
|---|---|
| D1 | **Im lặng** khi có phiên `DANG_DIEN_RA` (trên mọi màn, kể cả mở Danh mục hay Cài đặt giữa chuyến) và trên các màn thực địa: `/trip`, `/trip/qr/*`, `/scan`, `/q/*`. Màn kết quả `/trip/end` có nhạc trở lại. Hiệu ứng âm thanh không đổi. Hai màn `/scan`, `/q/*` khi không có phiên: *agent suy ra* từ "trong chuyến đi", vì khách đang đứng tại điểm |
| D2 | Công tắc "Âm thanh" giữ nguyên, không tự đổi |
| D3 | Dấu lá chỉ hiện ở lần quét tạo lượt ghé mới (cả mã mở bằng camera điện thoại khi có phiên), không hiện khi xem lại hoặc quét lại. Trang trí: `aria-hidden`; câu xác nhận hiện có vẫn là thông tin chính. Đóng xong thì ở yên tới khi rời trang. Điểm không có nội dung để mở giữ nguyên thẻ xác nhận hiện có, không có dấu |
| D4 | Dấu lá 500 ms (T1, ngoại lệ thời lượng như đường mòn). Giảm chuyển động hoặc công tắc tắt: mờ dần 150 ms, không phóng, không xoay |
| D5 | Cao độ đi theo thang ngũ cung, tính từ số lượt ghé `k` trên `n` điểm. `k = n` → hợp âm Đô trưởng rải rồi ngân, dưới 2 s, nhẹ hơn âm ăn mừng của màn kết quả. Quét lại, mã ngoài tuyến, khách tự do: "ting" như cũ |
| D6 | Hộp thoại: vị trí hai nút không đổi (Kết thúc bên trái, Đi tiếp bên phải) để không bấm nhầm theo thói quen; nút tô đậm cũng là nút nhận focus khi mở. Chữ, điều kiện hiện và tác dụng của hai nút không đổi |

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md`, `docs/spec/spec-M02.md` | v3.9 |
| `docs/design/design-system.md` | §4.3.1 token `--duration-stamp`, §4.3.1b, §5.3 |
| `MVP-Scope.md`; `screens/screen-spec/M02/screen-spec-SCR-M02-001.md`, `-002.md`, `-003.md`, `-005.md` | Đồng bộ câu mô tả |
| `src/shared/music/**`, `src/app/App.tsx`, `src/app/musicScope*.ts` | Phạm vi nhạc, tiếng "ting" theo tiến độ |
| `src/modules/m02/session/quietTrip*.ts`, `src/modules/m02/scan/**`, `src/modules/m02/content/ScanContent.*`, `src/modules/m02/end/**` | Gắn hành vi |
| `src/shared/ui/tokens.css` | `--duration-stamp` |
| Test liên quan | Cập nhật và thêm |

## 5. Kiểm thử chấp nhận

1. Danh mục có nhạc → bấm Bắt đầu, vào chuyến → nhạc tắt dần. Mở lại Danh mục giữa chuyến → vẫn im. Kết thúc chuyến → màn kết quả có nhạc.
2. Quét điểm mới → dấu lá đóng lên tên điểm; xem lại điểm đó → không có dấu.
3. Quét lần lượt các điểm → mỗi lần cao hơn; điểm làm đủ → hợp âm ngân.
4. Còn điểm chưa quét, bấm Kết thúc chuyến → "Đi tiếp" tô đậm và có focus. Quét đủ → "Kết thúc" tô đậm và có focus.
5. Tắt "Âm thanh" → không có tiếng nào; giảm chuyển động → dấu lá chỉ mờ dần.
