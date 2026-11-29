# Change Brief CHG-SEARCH-2026-11-30-01 — Tìm tuyến theo tên tuyến hoặc tên điểm dừng

| Trường | Nội dung |
|---|---|
| Change ID | CHG-SEARCH-2026-11-30-01 |
| Trạng thái | **APPROVED** (2026-11-30). Được sửa spec-M01 lên v3.4, đồng bộ tài liệu dẫn xuất và code theo §4 |
| Người đề xuất | Chủ dự án (chat 2026-11-30: du khách đã biết điểm muốn tới thì tìm theo tên); agent đề xuất cách làm |
| Người duyệt | Chủ dự án (chat 2026-11-30: "duyệt" cho toàn bộ đề xuất). *Chủ dự án điền tên tài khoản nếu cần* |
| Ngày duyệt | 2026-11-30 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.2 → v3.4; **v3.3 dành cho CHG-REC-2026-11-28-01 (specs/007-recommend-filters, PR #91) trong lô database chưa merge**). Thêm FR-M01-015, BR-M01-017, SC-M01-011. **Không đổi contract, không đổi dữ liệu, không cần migration**: dùng `checkpointSummaries[].checkpointName` đã có trong Published Route |
| Liên quan | US-M01-02, FR-M01-002, FR-M01-004 (Gợi ý tuyến), BR-M01-003 (không chấm điểm, không xếp hạng); MAS-B-008 (Mila gợi ý khi du khách chưa tương tác) |

## 1. Source

Chủ dự án, chat 2026-11-30: du khách chưa biết đi đâu đã có Gợi ý tuyến; du khách đã muốn tới những điểm nhất định thì cần tìm theo tên. Tìm tên điểm tham quan thì trả về các tuyến có tên khớp và các tuyến có điểm dừng có tên khớp. Hỏi: có thừa không, trùng hoàn toàn hay một phần, đặt ở màn nào. Agent đề xuất (§3), chủ dự án "duyệt".

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| Danh mục chỉ duyệt và mở Gợi ý tuyến; thẻ chỉ hiện **số** điểm dừng, không hiện tên | Ô tìm kiếm ở màn Danh mục tuyến, giữa đầu màn và danh sách. Gõ đến đâu danh sách lọc đến đó; xóa chữ thì hiện lại mọi tuyến |
| Muốn biết tuyến đi qua điểm nào phải mở từng tuyến | Tuyến được tìm ra nhờ điểm dừng thì thẻ có thêm dòng "Có điểm dừng: {tên}" |
| — | Không có kết quả: câu "Không có tuyến hay điểm dừng nào khớp với "{từ khóa}"." và nút "Xóa tìm kiếm" |

## 3. Quyết định đã chốt (2026-11-30)

| # | Quyết định |
|---|---|
| D1 | Vị trí: **chỉ** màn Danh mục tuyến (SCR-M01-001), giữa đầu màn (sau bong bóng của Mila) và danh sách. Không thêm màn mới; không đặt ở Gợi ý tuyến |
| D2 | Phạm vi so khớp: tên tuyến và tên mọi điểm dừng của tuyến (`checkpointSummaries`), **cả `vi` lẫn `en`**, bất kể ngôn ngữ đang chọn. Chỉ trong các tuyến chọn được của danh mục (FR-M01-002) |
| D3 | **Khớp một phần**: không phân biệt hoa thường, **không phân biệt dấu** (bỏ dấu thanh và dấu mũ, `đ` = `d`), khoảng trắng thừa bỏ qua. Từ khóa nhiều từ: tuyến khớp khi **mọi từ** đều có trong tên tuyến hoặc trong tên ít nhất một điểm dừng của tuyến (các từ có thể nằm ở những tên khác nhau), thứ tự nào cũng được |
| D4 | Dòng "Có điểm dừng: {tên}" / EN "Includes stop: {name}" liệt kê (theo thứ tự điểm dừng, ngôn ngữ đang chọn, cách nhau bằng dấu phẩy) các điểm dừng có tên chứa **mọi** từ của từ khóa; không điểm nào chứa đủ thì các điểm chứa ít nhất một từ (agent làm rõ khi code 2026-11-30: gõ "cây sấu" không kéo theo mọi điểm có chữ "cây"). Không có điểm dừng nào khớp (tuyến khớp nhờ tên) thì không có dòng |
| D5 | Thứ tự kết quả giữ đúng thứ tự danh mục; không chấm điểm, không xếp theo độ khớp (như BR-M01-003) |
| D6 | Từ khóa là state tạm trong bộ nhớ: giữ khi mở chi tiết tuyến rồi quay lại danh mục, mất khi tải lại trang; không lên URL, không lưu, không gửi đi đâu. Tìm kiếm chạy trên máy nên dùng được cả khi mất sóng với danh mục đã lưu |
| D7 | Ô tìm kiếm chỉ hiện khi danh mục có ít nhất một tuyến (kể cả dữ liệu đã lưu); không hiện khi đang tải lần đầu, lỗi nguồn hoặc danh mục rỗng |
| D8 | Gõ vào ô tìm kiếm là "du khách đang tương tác" như cuộn: phát sự kiện có sẵn `m01.catalog.interacted` (một lần), nên Mila không còn mời Gợi ý tuyến theo MAS-B-008 khi du khách đang tìm. Không thêm câu mới của Mila |
| D9 | Dải trang trí và con vật bay (design-system §9.3c) giữ nguyên; ô tìm kiếm vẽ đè lên dải bay như thẻ |
| D10 | Icon kính lúp vẽ SVG mới vào `assets/icons/` theo design-system §7 (người dùng cho phép 2026-11-10) |

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md` | v3.4: US-M01-02 mục 5–6, §4.2, FR-M01-015, BR-M01-017, §7 Route catalog, SC-M01-011, §11.4, change notes |
| `screens/screen-spec/M01/screen-spec-SCR-M01-001.md` | Phần tử mới (ô tìm kiếm, dòng điểm dừng khớp, kết quả rỗng), bảng copy, trạng thái, tương tác |
| `docs/design/design-system.md` | Ô tìm kiếm (§5.2), icon `search.svg` (§7) |
| `docs/mascot/MASCOT_BEHAVIOR_MATRIX.md` | MAS-B-008: điều kiện "chưa gõ tìm kiếm" |
| `assets/icons/search.svg` | Icon mới |
| `src/modules/m01/catalog/**`, `src/modules/m01/i18n/{vi,en}.ts` | Ô tìm kiếm, hàm so khớp, dòng điểm dừng khớp, kết quả rỗng |
| `e2e/m01/catalog-search.spec.ts` | E2E mới |

## 5. Copy (i18n)

| Tình huống | Tiếng Việt | English |
|---|---|---|
| Nhãn ô tìm kiếm (tên truy cập) | Tìm tuyến theo tên tuyến hoặc điểm dừng | Search routes by route or stop name |
| Chữ gợi ý trong ô | Tìm tên tuyến hoặc điểm dừng | Search routes or stops |
| Nút xóa trong ô / nút ở kết quả rỗng | Xóa tìm kiếm | Clear search |
| Dòng điểm dừng khớp trên thẻ | Có điểm dừng: {tên} | Includes stop: {name} |
| Kết quả rỗng | Không có tuyến hay điểm dừng nào khớp với "{từ khóa}". | No route or stop matches "{query}". |
| Thông báo cho trình đọc màn hình | Tìm thấy {n} tuyến | {n} routes found |

## 6. Kiểm thử chấp nhận

1. Gõ "cay sau" (không dấu) → hiện tuyến có tên hoặc điểm dừng "Cây Sấu …"; thẻ khớp nhờ điểm dừng có dòng "Có điểm dừng: …".
2. Gõ tên tiếng Anh của một điểm dừng khi đang ở tiếng Việt → vẫn ra tuyến đó; dòng điểm dừng hiện tên tiếng Việt.
3. Từ khóa hai từ chỉ khớp khi cả hai từ đều có (ở tên tuyến hoặc một điểm dừng).
4. Không khớp → câu kết quả rỗng có từ khóa và nút "Xóa tìm kiếm"; bấm thì hiện lại mọi tuyến.
5. Mở một tuyến rồi quay lại: từ khóa và danh sách lọc còn nguyên; tải lại trang thì mất.
6. Thứ tự kết quả giữ thứ tự danh mục.
7. Gõ tìm kiếm thì Mila không mời Gợi ý tuyến (MAS-B-008).
8. Không cuộn ngang ở 280–430 px; ô tìm kiếm có tên truy cập, vùng chạm ≥ 44 px.
