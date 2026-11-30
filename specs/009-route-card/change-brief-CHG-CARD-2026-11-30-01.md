# Change Brief CHG-CARD-2026-11-30-01 — Thẻ tuyến: thời gian gọn, chip hướng dẫn viên, "Xem chi tiết"

| Trường | Nội dung |
|---|---|
| Change ID | CHG-CARD-2026-11-30-01 |
| Trạng thái | **APPROVED** (2026-11-30). Được sửa spec-M01 lên v3.5, đồng bộ tài liệu dẫn xuất và code theo §4 |
| Người đề xuất | Chủ dự án (chat 2026-11-30: tối ưu thẻ tuyến cho du khách lần đầu; agent đóng vai du khách góp ý) |
| Người duyệt | Chủ dự án (chat 2026-11-30, sau khi xem mockup dựng trong app: "1. ok 2. ok 3. ok" và chốt icon ghim, icon giày, icon cờ). *Chủ dự án điền tên tài khoản nếu cần* |
| Ngày duyệt | 2026-11-30 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.4 → v3.5): nội dung thẻ tuyến (US-M01-02 mục 1, FR-M01-002, §7). **Không đổi contract**; dùng `guideTags` của [CHG-REC-2026-11-28-01](../007-recommend-filters/change-brief-CHG-REC-2026-11-28-01.md) nên **đi cùng lô database** (PR #91), lên sau migration |
| Liên quan | CHG-REC-2026-11-28-01 D4, D9 (`guideTags`, consumer chấp nhận route chưa có `guideTags`); BR-M01-012 (dấu cần gói vẫn quyết định ở chi tiết tuyến) |

## 1. Source

Chủ dự án, chat 2026-11-30: tag mức độ khó hình dung với du khách lần đầu; "Cần tải trước" không quan trọng ở bước chọn tuyến, thay bằng tag hướng dẫn viên. Agent góp ý thêm (thời gian dễ đọc, dấu hiệu bấm được). Chủ dự án chốt sau mockup:

- Giữ icon ghim trước tên tuyến.
- Thời gian: phút → giờ + phút gọn (105 → 1h45', 180 → 3h).
- Bỏ chip mức độ, thay bằng chip "Cần hướng dẫn viên" (icon cờ) / "Tự đi được" (icon giày).
- Thay chip "Cần tải trước" bằng "Xem chi tiết ›".
- Bản tiếng Anh viết "1h45m"; mức độ và việc tải trước vẫn ở màn chi tiết tuyến; thay đổi đi cùng lô database.

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| Thời lượng "105 phút" | **"1h45'"**; tròn giờ "3h"; dưới 1 giờ "45'". EN "1h45m", "3h", "45m". Trình đọc màn hình vẫn nghe câu đầy đủ "… 105 phút" |
| Chip mức độ (Nhẹ / Trung bình / Khó, có vạch) | **Bỏ khỏi thẻ** (vẫn ở chi tiết tuyến). Chỗ đó là chip hướng dẫn viên |
| — | Chip **"Tự đi được"** / EN "Self-guided" (icon giày) khi `guideTags` có `GUIDE_TU_THAM_QUAN`; chip **"Cần hướng dẫn viên"** / EN "Guide required" (icon cờ) khi chỉ có `GUIDE_CO_HUONG_DAN_VIEN`; không có `guideTags` (dữ liệu trước migration) thì không có chip |
| Chip "Cần tải trước" (viền ink) | **Bỏ khỏi thẻ** (ô Gói tải trước ở chi tiết tuyến vẫn giải thích, BR-M01-012). Góc phải dưới thẻ là **"Xem chi tiết ›"** / EN "View details ›", chữ `m01-forest`; cả thẻ vẫn là một liên kết, dòng này không phải liên kết riêng |
| Icon ghim trước tên | Giữ nguyên |

## 3. Quyết định đã chốt (2026-11-30)

| # | Quyết định |
|---|---|
| D1 | Tuyến gắn cả hai giá trị `guideTags` hiện "Tự đi được" (đi được một mình; có hướng dẫn viên là tùy chọn) |
| D2 | Mức độ khó và việc cần tải trước vẫn hiện ở SCR-M01-003 như hiện có; không đổi BR-M01-012 |
| D3 | Đi cùng lô database (PR #91): bản trên `main` chưa đọc `guideTags`, đưa lên trước thì thẻ mất mức độ mà chưa có chip thay |
| D4 | Icon mới `shoe.svg` (giày leo núi) và `flag.svg` (lá cờ) vẽ vào `assets/icons/` theo design-system §7 |

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md` | v3.5: US-M01-02 mục 1, FR-M01-002, §7 Route catalog, change notes |
| `screens/screen-spec/M01/screen-spec-SCR-M01-001.md` | E-10, E-11, E-13; phần tử chip hướng dẫn viên, "Xem chi tiết"; bảng copy |
| `docs/design/design-system.md` | §5.2 Route card; §7 icon `shoe.svg`, `flag.svg` |
| `assets/icons/shoe.svg`, `assets/icons/flag.svg` | Icon mới |
| `src/modules/m01/catalog/RouteCard.*`, `src/modules/m01/format.ts`, `src/modules/m01/i18n/{vi,en}.ts` | Thẻ tuyến |
| Test: `RouteCard.test.tsx`, `CatalogPage.test.tsx`, `i18n.test.ts` | Theo hành vi mới |

## 5. Kiểm thử chấp nhận

1. Tuyến 105 phút hiện "1h45'", 180 phút hiện "3h" (EN "1h45m", "3h").
2. Tuyến chỉ có "Đi cùng hướng dẫn viên" có chip "Cần hướng dẫn viên" với icon cờ; tuyến có "Tự tham quan được" có chip "Tự đi được" với icon giày.
3. Thẻ không còn chip mức độ và "Cần tải trước"; có "Xem chi tiết ›"; bấm bất kỳ đâu trên thẻ vẫn mở chi tiết tuyến.
4. Chi tiết tuyến vẫn hiện mức độ và ô Gói tải trước như cũ.
