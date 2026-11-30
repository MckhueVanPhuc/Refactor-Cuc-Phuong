# Change Brief CHG-GUIDE-2026-11-30-02 — "Cần hướng dẫn viên" là bắt buộc, loại trừ "Tự tham quan"

| Trường | Nội dung |
|---|---|
| Change ID | CHG-GUIDE-2026-11-30-02 |
| Trạng thái | **APPROVED** (2026-11-30). Phần frontend đi ngay; phần database vào lô database kế tiếp (§4) |
| Người đề xuất | Chủ dự án (chat 2026-11-30: chọn "Cần hướng dẫn viên" ở Gợi ý tuyến lại ra tất cả tuyến; "Cần hướng dẫn viên có nghĩa là tuyến này đi qua những cung đường nguy hiểm, bắt buộc phải có hướng dẫn viên đi cùng") |
| Người duyệt | Chủ dự án (chat 2026-11-30: "có thực hiện hết đi"). *Chủ dự án điền tên tài khoản nếu cần* |
| Ngày duyệt | 2026-11-30 |
| Loại thay đổi (runbook §4) | Sửa nghĩa đã chốt ở [CHG-REC-2026-11-28-01](../007-recommend-filters/change-brief-CHG-REC-2026-11-28-01.md) D4. spec-M03 v3.8 → v3.9, spec-M01 v3.5 → v3.6. Không đổi hình dạng contract (vẫn là mảng), chỉ đổi số giá trị hợp lệ và nghĩa |
| Liên quan | CHG-REC D4, D5 (migration đã gán cả hai giá trị cho mọi tuyến); CHG-CARD-2026-11-30-01 (chip trên thẻ) |

## 1. Source và nguyên nhân

Sau migration 2026-11-30, chọn "Cần hướng dẫn viên" ở Gợi ý tuyến trả về mọi tuyến. Nguyên nhân: (1) D4 của CHG-REC hiểu `GUIDE_CO_HUONG_DAN_VIEN` là "đi được cùng hướng dẫn viên" và cho tuyến dễ gắn cả hai; (2) D5 gán cả hai giá trị cho mọi tuyến. Nghĩa đúng (chủ dự án): **bắt buộc** có hướng dẫn viên vì cung đường nguy hiểm. Hệ quả an toàn: thẻ đang ưu tiên "Tự đi được" nên tuyến nguy hiểm hiện "Tự đi được".

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| `GUIDE_CO_HUONG_DAN_VIEN` = có thể đi cùng hướng dẫn viên; tuyến gắn được cả hai | = **bắt buộc** có hướng dẫn viên (cung đường nguy hiểm). Hai giá trị **loại trừ nhau**: mỗi tuyến **đúng một** |
| Editor bước 3: nhóm ô tích "Đi cùng hướng dẫn viên" / "Tự tham quan được" | **Chọn một** (radio): "Bắt buộc có hướng dẫn viên" / "Tự tham quan được"; gợi ý: "Chọn một: tuyến qua cung đường nguy hiểm chọn "Bắt buộc có hướng dẫn viên"; còn lại chọn "Tự tham quan được"." Tuyến đang mang cả hai hiện chưa chọn, kèm câu "Tuyến này đang mang cả hai, hãy chọn lại một." |
| Xuất bản cần ít nhất một giá trị | Cần **đúng một**; mang cả hai thì panel "Còn thiếu để xuất bản" báo thiếu Hướng dẫn viên |
| Thẻ tuyến: có `GUIDE_TU_THAM_QUAN` → "Tự đi được" (kể cả khi có cả hai) | Có `GUIDE_CO_HUONG_DAN_VIEN` → **"Cần hướng dẫn viên"** (kể cả khi dữ liệu còn mang cả hai: an toàn trước); chỉ có `GUIDE_TU_THAM_QUAN` → "Tự đi được" |
| Bộ lọc Gợi ý tuyến | Không đổi logic (HOẶC trong nhóm). Khi mỗi tuyến chỉ mang một giá trị, "Cần hướng dẫn viên" chỉ trả tuyến bắt buộc có hướng dẫn viên |

## 3. Quyết định

| # | Quyết định |
|---|---|
| D1 | Nhãn cho cán bộ: "Bắt buộc có hướng dẫn viên" / "Tự tham quan được". Nhãn cho du khách giữ: bộ lọc "Cần hướng dẫn viên" / "Tự tham quan"; chip thẻ "Cần hướng dẫn viên" / "Tự đi được" |
| D2 | Dữ liệu đang mang cả hai (do CHG-REC D5) **không** sửa tự động: chỉ cán bộ biết tuyến nào nguy hiểm. Cán bộ mở từng tuyến, chọn một, xuất bản lại. Trong lúc chờ, thẻ hiện "Cần hướng dẫn viên" (an toàn trước) |
| D3 | Đi ngay (frontend): thẻ, editor bước 3, kiểm "đúng một" trước khi xuất bản ở trang quản trị. Lô database kế tiếp: `app.display_name` đổi nhãn sang "Bắt buộc có hướng dẫn viên", và database chặn lưu/xuất bản khi mang cả hai. Trong lúc chờ, nhãn ô chọn tạm nằm ở `GUIDE_CHOICE_LABELS` (vì `DISPLAY_NAMES` phải khớp `app.display_name`, sqlCatalog.test) |

## 4. Phạm vi file

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M03.md` | v3.9: §5.1 `guideTags` (đúng một, nghĩa bắt buộc), §5.5 gợi ý, §6.1 bước 3, change notes |
| `docs/spec/spec-M01.md` | v3.6: Published Route input `guideTags`, FR-M01-002 chip, change notes |
| `screens/screen-spec/M03/screen-spec-SCR-M03-002.md` | E-39 thành chọn một |
| `screens/screen-spec/M01/screen-spec-SCR-M01-001.md` | E-27 thứ tự ưu tiên chip |
| `src/modules/m01/catalog/RouteCard.*`, `src/modules/m03/route-admin/steps/TagsStep.tsx`, `src/modules/m03/messages/{displayNames,hints}.ts`, `src/modules/m03/validation/publishGaps.ts` + test | Code |
| Lô database 2 (`feat/db-batch-2`): `supabase/migrations/20261130090000_guide_01_exclusive.sql`, `supabase/tests/guide_01_exclusive.test.sql`, `DISPLAY_NAMES.guideTag` | `app.display_name` đổi nhãn; `app.route_publish_issues` chặn xuất bản khi mang cả hai (lưu nháp vẫn nhận cả hai để cán bộ sửa dần); bỏ `GUIDE_CHOICE_LABELS` |

## 5. Việc của cán bộ sau khi bản này lên web

Mở từng tuyến ở trang quản trị → bước 3 → chọn **một** ý Hướng dẫn viên (Đỉnh Mây Bạc, Bống – Bản Khanh: "Bắt buộc có hướng dẫn viên") → xuất bản lại.
