# Screen Inventory — Cúc Phương Quest

Cập nhật 2026-12-20. Danh mục 18 màn hình và FR coverage gốc lập theo baseline V2 (M01 v3.2, M02 v3.3, M03 v3.7); spec hiện hành đã phát triển tới M01 v3.8, M02 v3.8, M03 v3.9 cùng Mascot v1.11 và Park Map v1.6. Toàn bộ **18/18 màn** (M01: 4, M02: 4, M03: 10) đã được hiện thực trong `src/` kèm các overlay dùng chung trên màn du khách (Mascot Mila, Park Map). Mockup HTML tĩnh có cho 13 màn trong `screens/html/` (M01: 1, M02: 2, M03: 10), kèm demo tương tác M03 trong `screens/html/interactive/`.

| Danh mục | Screens | Coverage | Nội dung |
|---|---:|---|---|
| [M01 — Route Planning & Preparation](screen-list-M01.md) | 4 | 14/14 FR | Danh mục thẻ tuyến, gợi ý, chi tiết/chuẩn bị, package offline |
| [M02 — Field Quest Experience](screen-list-M02.md) | 4 | 26/26 FR | Phiên/scanner, nội dung điểm tham quan, kết thúc phiên, trang mở từ mã QR |
| [M03 — Operations & Content Administration](screen-list-M03.md) | 10 | 18/18 FR | Đăng nhập, lời mời/khôi phục, tuyến, biên tập tuyến, thư viện điểm dừng, điểm tham quan & nội dung, xem lại & xuất bản, báo cáo, tài khoản, nhật ký hệ thống |

Tổng inventory: 18 module screens. Coverage 58/58 FR đang dùng gồm cả embedded/background/backend behavior, không hàm ý 58 UI features đã triển khai. Các màn Should có thể chưa có trong release tối thiểu theo [MVP Scope](../../MVP-Scope.md).

## Quy ước

- Giữ các ID SCR-M01/M02/M03 hiện hữu; ID không bao giờ được đánh lại hay dùng lại; màn mới nhận ID tiếp theo. Authentication bắt buộc của admin thuộc danh mục M03; không tạo namespace/module màn hình dùng chung riêng.
- Screen là user goal/navigation destination; tab/dialog/panel/banner là embedded UI. Background job/data invariant được trace riêng, không biến thành screen.
- Tất cả FN/FR dùng ID đầy đủ trong inventory/coverage. Screen suffix trong coverage được giải thích tại từng file.
- Priority kế thừa function trong MVP Scope; screen Must có thể chứa action Should. Không vì dùng chung screen mà nâng tất cả capability lên Must.
- M01–M02 không có tài khoản du khách. M03 bắt buộc authenticated role và online.
- Spec mới là baseline hành vi; layout/gộp màn và supporting UX là quyết định thiết kế ghi tại inventory này. Nội dung ngoài spec không được đưa vào FR coverage.
- Screen specification chi tiết nằm trong [screen-spec](../screen-spec/), mỗi screen một file `screen-spec-SCR-Mxx-nnn.md`, trạng thái Draft (mockup HTML tĩnh có cho 13 màn trong screens/html/, chưa sign-off UX). Mục §7 của từng screen list ghi file tương ứng. Mọi câu hỏi trong mục Open questions của từng file đã được chốt (Resolved); chữ thông báo M03 nằm trong danh mục Spec M03 §5.6, chữ của M01/M02 nằm trong bảng copy i18n của từng file.

## Luồng xuyên module

Visitor vào SCR-M01-001 → chọn/chuẩn bị tuyến tại SCR-M01-003 → handoff v3 hợp lệ vào SCR-M02-001 → nội dung tại SCR-M02-002 → kết thúc tại SCR-M02-003. Bất kỳ ai quét mã QR bằng camera điện thoại đều vào SCR-M02-004: có phiên trong cùng trình duyệt thì xử lý như quét trong app, không có phiên thì xem nội dung ở chế độ khách tự do. Admin vào SCR-M03-000; lời mời/khôi phục mật khẩu dùng SCR-M03-007; sau authorization mới vào các màn M03 theo quyền.
