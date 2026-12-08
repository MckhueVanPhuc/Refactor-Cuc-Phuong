# Change Brief CHG-UI-2026-12-08-01 — Tinh chỉnh giao diện du khách

| Trường | Nội dung |
|---|---|
| Change ID | CHG-UI-2026-12-08-01 |
| Trạng thái | **APPROVED** (2026-12-08). Chủ dự án yêu cầu trực tiếp sau khi thử trên điện thoại |
| Người đề xuất / duyệt | Chủ dự án (chat 2026-12-08, kèm ảnh chụp màn hình) |
| Loại thay đổi (runbook §4) | **Chỉ hình thức** (design-system, screen spec). Không đổi spec-M01/M02 hay spec-Mascot, không đổi hành vi, contract hay dữ liệu, không cần migration |
| Liên quan | CHG-AUDIO-2026-12-07-02 (hiệu ứng nút T3, design-system §4.3.1a); CHG-MASCOT-2026-11-25-06 D9 (vị trí hộp thoại kết thúc chuyến) |

## Quyết định

| # | Màn | Hiện tại | Mới |
|---|---|---|---|
| D1 | Danh mục SCR-M01-001 | "Gợi ý tuyến" có vệt sáng | Thêm **lơ lửng** (giữ vệt sáng) |
| D2 | Chuyến đi SCR-M02-001 | Hộp thoại kết thúc chuyến ở đáy màn (CHG-MASCOT-2026-11-25-06 D9) | Ở **giữa màn**; nội dung, nút, lớp phủ, focus, Esc giữ nguyên |
| D3 | Chuyến đi SCR-M02-001 | Thanh tiến trình chia đoạn không có hiệu ứng lặp | **Vạch vàng** (điểm tiếp theo) có **vệt sáng** như nút (T3, chỉ khi `data-decor="on"`); vạch xanh và rãnh không có |
| D4 | Gợi ý tuyến SCR-M01-002 | "Bỏ chọn tất cả" ở giữa, ngay trên "Xem tuyến phù hợp" | **Cùng dòng với tiêu đề nhóm "Thời gian", căn phải**; vẫn chỉ hiện khi có ý được chọn; vùng chạm 44 px nhưng không làm dòng cao thêm nên hiện/ẩn không xô các nhóm |
| D5 | Chi tiết tuyến SCR-M01-003 | Ô Cảnh báo an toàn chữ 16 px, khoảng dòng 1.5, các ý cách 8 px, emoji 20 px | Chữ các ý **15 px**, khoảng dòng **1.35**, các ý cách **4 px**, emoji **18 px**, khoảng tiêu đề → nội dung 8 px; nội dung từ DB giữ nguyên, tiêu đề giữ nguyên |

## Phạm vi file

| Đường dẫn | Nội dung |
|---|---|
| `docs/design/design-system.md` | §4.3.1a (thêm lơ lửng cho "Gợi ý tuyến", vạch vàng), thanh tiến trình, lớp phủ hộp thoại |
| `screens/screen-spec/M01/screen-spec-SCR-M01-001.md`, `-002.md`, `-003.md`; `screens/screen-spec/M02/screen-spec-SCR-M02-001.md`, `-003.md` | Ghi chú hình thức |
| `src/shared/ui/tokens.css` | `--font-size-safety-emoji` 18px, `--font-size-safety-line`, `--line-height-safety` |
| `src/modules/m01/catalog/CatalogPage.tsx`, `src/modules/m01/recommendation/RecommendPage.tsx` + `.module.css`, `src/modules/m01/route-detail/SafetyWarningCard.module.css` | D1, D4, D5 |
| `src/modules/m02/end/FinalPrompt.tsx` + `.module.css`, `src/modules/m02/journey/RouteJourneyMap.tsx` | D2, D3 |
| `src/shared/motion/buttonFx.test.ts` | Danh sách chỗ có hiệu ứng |

## Kiểm thử chấp nhận

1. "Gợi ý tuyến" ở danh mục lên xuống nhẹ và có vệt sáng; tắt "Hiệu ứng chuyển động" thì đứng yên.
2. Bấm "Kết thúc chuyến" → hộp thoại ở giữa màn; "Kết thúc", "Đi tiếp", Esc như cũ.
3. Vạch vàng của thanh tiến trình có vệt sáng quét; vạch xanh không có.
4. Chọn một ý → "Bỏ chọn tất cả" hiện ở cuối dòng "Thời gian", các nhóm không bị xô; bấm → bỏ hết, focus về ý đầu.
5. Ô Cảnh báo an toàn thấp hơn rõ rệt, chữ vẫn đọc rõ; không cuộn ngang ở 280–430 px.
