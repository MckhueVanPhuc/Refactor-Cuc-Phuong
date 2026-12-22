# Screen Spec: Danh mục tuyến

| Field | Value |
|---|---|
| Screen ID | `SCR-M01-001` |
| Screen name | Danh mục tuyến |
| Module | `M01` |
| Actor | Visitor |
| Priority | Must |
| Mockup | Chưa có |
| Status | Draft — đồng bộ [Spec M01 v3.5](../../../docs/spec/spec-M01.md) và [Spec Mascot v1.3](../../../docs/spec/spec-Mascot.md) cho Mila |

Nguồn hành vi/contract: [Spec M01](../../../docs/spec/spec-M01.md) (Published Route input theo [Spec M03 v3.7](../../../docs/spec/spec-M03.md) §5.1). Priority do [MVP Scope](../../../MVP-Scope.md) sở hữu. Screen là tài liệu dẫn xuất, không thêm field, permission hoặc transition vào baseline. Mascot Mila theo [Spec Mascot](../../../docs/spec/spec-Mascot.md) v1.0 (slot §5.1, BR-MAS-01 đến BR-MAS-19, câu §5.6); Mila không thay, không che câu nào của màn này.

Các Type/pattern trong inventory và §8 là đề xuất trình bày; control có thể gộp/tách khi thiết kế nhưng phải giữ hành vi, dữ liệu và guard. Trong §9: **Confirmed** có nguồn baseline, **Proposed** chờ UX review, **Open** có clarification chưa được nguồn xác nhận. Draft không đồng nghĩa frontend/prototype đã được nghiệm thu. Chữ hiển thị cho người dùng chỉ là các câu trong ngoặc kép, câu của khóa MSG-* và bảng copy; tên trường, mã enum/trạng thái, định danh và khóa MSG-* trong tài liệu này chỉ để truy vết cho người phát triển, không bao giờ hiện trên giao diện.

## 1. Purpose

**Shown when:** Entry mặc định của visitor khi mở ứng dụng. Nếu trình duyệt chưa có `LanguagePreference`, bước chọn ngôn ngữ `vi`/`en` chặn trước khi vào danh mục (US-M01-01 mục 1). Vào bằng link QR công khai (`/q/{qrIdentifier}`) không đi qua màn này mà mở SCR-M02-004.

**The user leaves when:** Mở chi tiết tuyến (SCR-M01-003), mở gợi ý tuyến (SCR-M01-002), mở quản lý tài nguyên offline (SCR-M01-004), hoặc đổi ngôn ngữ (ở lại màn này).

## 2. Mockup

Chưa có mockup cho màn này. Không suy ngược business rule từ bất kỳ ảnh mockup nào về sau.

## 3. Element inventory

| # | Element ID | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|---|
| 1 | E-SCR-M01-001-01 | Language selection step | Panel/dialog chặn | Chọn `vi` hoặc `en`; chỉ hiện khi chưa có `LanguagePreference` và vào bằng entry thường | Conditional | Chỉ nhận `vi`/`en`; giá trị khác bị từ chối (FR-M01-001); chưa chọn thì chưa vào danh mục |
| 2 | E-SCR-M01-001-02 | Language control VI/EN | Toggle (control dùng chung) | `LanguagePreference.languageCode`; có trên mọi màn du khách | Yes | Đổi có hiệu lực ngay cho UI và nội dung `vi/en` có sẵn, không đổi trạng thái package (BR-M01-001) |
| 3 | E-SCR-M01-001-03 | Screen title | Header text | Tên màn hình theo ngôn ngữ đã chọn | Yes | Non-empty |
| 4 | E-SCR-M01-001-04 | Stale data notice | Text | Nhãn "dữ liệu cũ/chưa chắc mới nhất" khi đang hiển thị local view | Conditional | Hiện khi không đọc được nguồn; không khẳng định là mới nhất (FR-M01-002) |
| 5 | E-SCR-M01-001-05 | Route card list | List | Published Route từ M03; chỉ gồm tuyến `status = HOAT_DONG` và `activeContentVersion` hợp lệ | Yes | Tuyến `TAM_DONG`/`LUU_TRU` hoặc thiếu `activeContentVersion` không xuất hiện (BR-M01-002) |
| 6 | E-SCR-M01-001-06 | Card thumbnail | Image | `thumbnail.sourceRef` | Yes | Ảnh lỗi → placeholder trung tính; thẻ vẫn dùng được (US-M01-02 mục 4) |
| 7 | E-SCR-M01-001-07 | Card name | Text | `name.vi`/`name.en` theo ngôn ngữ đã chọn | Yes | Không tự sinh giá trị thiếu |
| 8 | E-SCR-M01-001-08 | Card short description | Text | `shortDescription.vi`/`.en` | Yes | Như trên |
| 9 | E-SCR-M01-001-09 | Card distance | Text | `distanceKm` (km) | Yes | Hiển thị đúng giá trị nguồn (> 0, ≤ 100, tối đa 1 chữ số thập phân theo contract) |
| 10 | E-SCR-M01-001-10 | Card duration | Text | `durationMin` viết gọn giờ + phút: 105 → "1h45'", 180 → "3h", 45 → "45'" (EN "1h45m") (CHG-CARD-2026-11-30-01) | Yes | Đúng giá trị nguồn (> 0, ≤ 1440); trình đọc màn hình nghe câu đầy đủ "… {phút} phút" |
| 11 | E-SCR-M01-001-11 | Card difficulty | — | **Bỏ khỏi thẻ 2026-11-30** (CHG-CARD-2026-11-30-01); mức độ vẫn ở SCR-M01-003. Chỗ này là E-27 | — | — |
| 12 | E-SCR-M01-001-12 | Card checkpoint count | Text | `checkpointCount` | Yes | Số nguyên ≥ 0 từ snapshot đang hoạt động |
| 13 | E-SCR-M01-001-13 | Offline-needed mark | — | **Bỏ khỏi thẻ 2026-11-30** (CHG-CARD-2026-11-30-01); ô Gói tải trước ở SCR-M01-003 vẫn giải thích (BR-M01-012). Chỗ này là E-28 | — | — |
| 27 | E-SCR-M01-001-27 | Card guide mark (CHG-CARD-2026-11-30-01) | Badge | "Cần hướng dẫn viên" (icon cờ) khi `guideTags` có `GUIDE_CO_HUONG_DAN_VIEN` (kể cả dữ liệu còn mang cả hai — an toàn trước, CHG-GUIDE-2026-11-30-02); "Tự đi được" (icon giày) khi chỉ có `GUIDE_TU_THAM_QUAN` | Conditional | Không có `guideTags` (dữ liệu trước migration) thì không có chip |
| 28 | E-SCR-M01-001-28 | Card "Xem chi tiết ›" (CHG-CARD-2026-11-30-01) | Text cue | Góc phải dưới thẻ | Yes | Không phải liên kết riêng: cả thẻ là liên kết (E-14); ẩn với trình đọc màn hình vì tên liên kết đã đủ |
| 14 | E-SCR-M01-001-14 | Action: Mở chi tiết tuyến | Tap card | Mở SCR-M01-003 với tuyến đã chọn | Yes | Chỉ với tuyến đang chọn được |
| 15 | E-SCR-M01-001-15 | Action: Gợi ý tuyến | Button | Mở SCR-M01-002 | Yes | None |
| 16 | E-SCR-M01-001-16 | Action: Cài đặt (trước là Tài nguyên offline, đổi tên 2026-11-29) | Tab trên thanh tab dưới, icon bánh răng (2026-11-21; trước là liên kết trên thanh app) | Mở SCR-M01-004 | Yes | None |
| 20 | E-SCR-M01-001-20 | Tab bar | Thanh tab cố định ở đáy (design-system §5.2) | Ba mục: Tuyến (SCR-M01-001), Quét QR (SCR-M02-005), Cài đặt (SCR-M01-004; trước là Tài nguyên, đổi tên 2026-11-29); có trên mọi màn M01 | Yes | Tab của màn đang mở được đánh dấu, không chỉ bằng màu |
| 17 | E-SCR-M01-001-17 | Loading state | Spinner | Đang đọc nguồn | Conditional | Hiện khi đang tải |
| 18 | E-SCR-M01-001-18 | Empty state | Text | Không có tuyến nào chọn được | Conditional | Hiện khi nguồn trả về nhưng không có tuyến `HOAT_DONG` hợp lệ |
| 19 | E-SCR-M01-001-19 | Source unavailable | Text | Không đọc được nguồn và không có local view | Conditional | Request lỗi dù trình duyệt báo online vẫn coi là nguồn không khả dụng |
| 21 | E-SCR-M01-001-21 | Mascot Mila | Ảnh + bong bóng trong slot (Spec Mascot §5.1) | Hero phương án C (spec-Mascot v1.6, CHG-MASCOT-2026-11-25-06): tiêu đề một hàng riêng; hàng dưới nút "Gợi ý tuyến" bên trái, Mila DOCK đứng trên dải đồi có dương xỉ và cành lá trong cột bề rộng cố định bên phải (96px; 88px khi màn < 360px), đổi VI/EN chỉ đổi chữ, không phần tử nào dịch chuyển; nút "Gợi ý tuyến" là viên thuốc kính mờ (bản thiết kế của chủ dự án 2026-11-29); lá trôi lặp liên tục khi trang trí bật (tia nắng bỏ 2026-11-29); bong bóng mở dưới hero dạng popover nổi, đuôi chỉ lên Mila, Mila không đổi chỗ, ô tìm kiếm và danh sách đứng yên, đóng khi chạm ra ngoài hoặc cuộn (2026-12-22; trước: danh sách trượt xuống; design-system §9.3a). Lớp phủ giới thiệu INTRO một lần sau lần chọn ngôn ngữ đầu tiên: phủ cả màn, Mila và một bong bóng ở giữa, "Chạm để bắt đầu", không nút "Bỏ qua" (§9.3b; Spec Mascot US-MAS-01). Trạng thái rỗng và lỗi nguồn (INLINE). Không có Mila trên bước chọn ngôn ngữ. Câu: bảng copy bên dưới | Conditional (Could, MVP-Scope §3.6) | Chỉ trong slot, không chiếm focus, ảnh `alt=""`; bong bóng ≤ 90 ký tự, có nút đóng (trừ bong bóng lớp phủ giới thiệu: một câu dài hơn, đóng bằng chạm, Back hoặc Esc; `role="dialog"`, focus vào lớp phủ rồi trả về tiêu đề); không có nút ẩn Mila; tôn trọng giảm chuyển động (BR-MAS-11, BR-MAS-17); v1.1: cỡ theo design-system §9.2, bong bóng kiểu "Giấy dã ngoại" §9.3, chạm theo ngữ cảnh và chạm nhiều lần (BR-MAS-12, 22), cử chỉ tự động ở màn Mila đứng chờ (BR-MAS-21), công tắc chuyển động ở SCR-M01-004 (v1.3) |
| 23 | E-SCR-M01-001-23 | Con vật bay (2026-11-29) | Trang trí T3 (design-system §9.3c) | Hai bướm, một chim nhỏ, bốn đom đóm bay chầm chậm ở phần giữa màn, **sau** thẻ tuyến (2026-11-30); bướm và chim bay xuyên ngang màn, đom đóm trong lề | Conditional | Chỉ khi trang trí bật; `aria-hidden`, không nhận con trỏ, không nằm trên ô Gợi ý tuyến và Mila ở lần mở đầu; công tắc Hiệu ứng chuyển động dừng được |
| 24 | E-SCR-M01-001-24 | Ô tìm kiếm (v3.4, CHG-SEARCH-2026-11-30-01) | Search input có icon kính lúp và nút xóa (design-system §5.2 "Ô tìm kiếm") | Từ khóa tạm trong bộ nhớ; lọc danh sách khi gõ (FR-M01-015) | Conditional | Chỉ hiện khi danh mục có ít nhất một tuyến (kể cả local view); khớp một phần, không phân biệt hoa thường và dấu, tên tuyến và tên điểm dừng cả `vi`/`en`, mọi từ phải có (BR-M01-017); không gửi đi, không lưu |
| 25 | E-SCR-M01-001-25 | Card matched checkpoints | Text | Tên các điểm dừng (`checkpointSummaries[].checkpointName`, ngôn ngữ đang chọn, theo thứ tự) chứa mọi từ của từ khóa; không điểm nào chứa đủ thì các điểm chứa ít nhất một từ | Conditional | Chỉ khi đang tìm và có điểm dừng khớp |
| 26 | E-SCR-M01-001-26 | Search no-result | Text + action | Câu kết quả rỗng có từ khóa, nút "Xóa tìm kiếm" | Conditional | Không nới lỏng từ khóa; bấm nút thì hiện lại mọi tuyến |
| 22 | E-SCR-M01-001-22 | Công tắc "Chuyển động" của Mila | **Bỏ ở v1.3**: thanh đầu trang không còn nút chuyển động; công tắc duy nhất ở màn Cài đặt SCR-M01-004 (Spec Mascot BR-MAS-21) | — | — | — |

**Copy cố định (i18n vi/en).** Chuỗi hiển thị cho du khách là tài nguyên i18n đóng gói sẵn cùng ứng dụng (dùng được khi không có mạng), chọn theo `LanguagePreference`. Spec M01/M02 chỉ cố định một số câu; các câu còn lại dưới đây là chữ chốt ở mức screen spec, không thêm hành vi mới.

| Tình huống | Tiếng Việt | English |
|---|---|---|
| Tiêu đề màn | Danh mục tuyến | Routes |
| Nhãn điều hướng | Danh mục tuyến · Gợi ý tuyến · Cài đặt | Routes · Route suggestions · Settings |
| Ô tìm kiếm — tên truy cập (E-24) | Tìm tuyến theo tên tuyến hoặc điểm dừng | Search routes by route or stop name |
| Ô tìm kiếm — chữ gợi ý (E-24) | Tìm tên tuyến hoặc điểm dừng | Search routes or stops |
| Nút xóa tìm kiếm (E-24, E-26) | Xóa tìm kiếm | Clear search |
| Điểm dừng khớp trên thẻ (E-25) | Có điểm dừng: {tên} | Includes stop: {name} |
| Tìm không có kết quả (E-26) | Không có tuyến hay điểm dừng nào khớp với "{từ khóa}". | No route or stop matches "{query}". |
| Số kết quả (chỉ cho trình đọc màn hình) | Tìm thấy {n} tuyến | {n} routes found |
| Thanh tab — chú thích dưới icon (2026-11-21; mục ba đổi 2026-11-29) | Tuyến · Quét QR · Cài đặt | Routes · Scan QR · Settings |
| Thanh tab — tên vùng điều hướng (trình đọc màn hình) | Điều hướng chính | Main navigation |
| Nhãn nhóm điều khiển ngôn ngữ | Ngôn ngữ | Language |
| Bước chọn ngôn ngữ — tiêu đề (panel hiện cả hai dòng cùng lúc, tiếng Việt trước, vì chưa có ngôn ngữ đã chọn; quyết định người dùng 2026-11-08) | Chọn ngôn ngữ | Choose your language |
| Bước chọn ngôn ngữ — lời dẫn (hiện cả hai dòng như tiêu đề) | Chọn ngôn ngữ để bắt đầu hành trình khám phá Vườn quốc gia Cúc Phương. | Choose a language to begin your journey through Cuc Phuong National Park. |
| Chip hướng dẫn viên (E-27) | Tự đi được · Cần hướng dẫn viên | Self-guided · Guide required |
| Dấu bấm được (E-28) | Xem chi tiết › | View details › |
| Số điểm dừng / quãng đường / thời lượng (câu cho trình đọc màn hình) | {n} điểm dừng · {km} km · {phút} phút | {n} stops · {km} km · {min} min |
| Thời lượng hiện trên thẻ (E-10) | {h}h{m}' · {h}h · {m}' | {h}h{m}m · {h}h · {m}m |
| Danh sách trống | Hiện chưa có tuyến nào để chọn. | No routes are available right now. |
| Hiển thị dữ liệu đã lưu | Dữ liệu đã lưu, có thể chưa phải bản mới nhất. | Saved data, which may not be the latest. |
| Không đọc được nguồn, chưa có dữ liệu | Chưa tải được danh sách tuyến. Hãy kiểm tra kết nối và thử lại. | Could not load the routes. Check your connection and try again. |
| Lời nhắc cập nhật ứng dụng (shell dùng chung cho mọi màn du khách M01/M02; quyết định người dùng 2026-10-30) | Đã có phiên bản mới của ứng dụng. | A new version of the app is available. |
| Nút áp dụng bản mới | Cập nhật | Update |
| Nút hoãn | Để sau | Later |
| Cập nhật bị hoãn (đang tải gói hoặc có chuyến đi đang diễn ra) | Ứng dụng đang tải gói hoặc có chuyến đi đang diễn ra. Hãy thử cập nhật lại sau khi xong. | A route download or trip is in progress. Please try updating again when it finishes. |
| Lớp phủ giới thiệu, sau lần chọn ngôn ngữ đầu tiên (MSG-MAS-001, v1.3) | Chào bạn! Mình là Mila, rái cá thám hiểm của Cúc Phương. Mình sẽ đồng hành cùng bạn trong suốt chuyến tham quan này. Cùng chọn một tuyến nhé! | Hi! I'm Mila, Cúc Phương's otter explorer. I'll be with you throughout this visit. Let's pick a route! |
| Dòng gợi ý dưới Mila trong lớp phủ (v1.3) | Chạm để bắt đầu | Tap to start |
| Mila chào du khách quay lại (MSG-MAS-004) | Chào mừng bạn quay lại! Hôm nay mình đi tuyến nào đây? | Welcome back! Which route are we taking today? |
| Mila khi danh mục tải lâu (MSG-MAS-005) | Mình đang mở bản đồ các tuyến… | Unfolding the route map… |
| Mila gợi ý khi chưa chọn tuyến (nút "Gợi ý tuyến") (MSG-MAS-008) | Chưa biết chọn tuyến nào? Để mình gợi ý cho. | Not sure which route? Let me suggest one. |
| Chạm Mila ở danh mục (MSG-MAS-009) | Chạm vào một tuyến để xem chi tiết, hoặc thử Gợi ý tuyến. | Tap a route for details, or try Route suggestions. |
| Tên truy cập khi chạm Mila | Hỏi Mila | Ask Mila |
| Nút đóng bong bóng của Mila | Đóng lời nhắn | Dismiss message |
| Chạm Mila lần nữa (MSG-MAS-012) | Bấm Gợi ý tuyến, mình chọn giúp theo thời gian và sở thích của bạn. | Tap Route suggestions and I'll pick by your time and interests. |
| Mila khi bị chạm liên tục (MSG-MAS-085) | Ui, chóng mặt quá! | Whoa, I'm dizzy! |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Language required | Chỉ bước chọn ngôn ngữ | Chưa có `LanguagePreference`, entry thường |
| Loading | Spinner tại vùng danh sách | Đang đọc/làm mới nguồn |
| Has routes | Danh sách thẻ tuyến | Nguồn trả về ít nhất một tuyến chọn được |
| Empty | Thông báo không có tuyến | Không có tuyến `HOAT_DONG` hợp lệ |
| Stale / offline | Danh sách local cuối cùng kèm nhãn dữ liệu cũ | Mất nguồn nhưng có local view |
| Source unavailable | Thông báo không đọc được nguồn | Mất nguồn, không có local view |
| Image failed | Placeholder trung tính trên thẻ | Ảnh không tải được |
| Route removed | Tuyến biến mất khỏi danh sách | Làm mới nguồn thành công báo tuyến `TAM_DONG`/`LUU_TRU` (US-M01-05) |
| Searching | Chỉ các tuyến khớp từ khóa, theo thứ tự danh mục; thẻ khớp nhờ điểm dừng có dòng "Có điểm dừng: …" | Ô tìm kiếm có chữ (FR-M01-015) |
| Search no result | Câu kết quả rỗng có từ khóa và nút "Xóa tìm kiếm" | Không tuyến nào khớp từ khóa |

## 5. Interactions and navigation

| # | Element | User action | System response | Destination screen / result |
|---|---|---|---|---|
| 1 | Language selection step | Chọn `vi` hoặc `en` | Lưu và công bố `LanguagePreference`; vào danh mục | State update |
| 2 | Language control | Đổi VI/EN | Cập nhật `LanguagePreference` ngay; đổi UI và nội dung có sẵn | State update |
| 3 | Route card | Tap | Mở chi tiết tuyến | `SCR-M01-003` |
| 4 | Gợi ý tuyến | Tap | Mở màn gợi ý | `SCR-M01-002` |
| 5 | Cài đặt | Tap (tab Cài đặt) | Mở quản lý package | `SCR-M01-004` |
| 7 | Tab Quét QR | Tap | Mở màn Quét QR, camera bật ngay | `SCR-M02-005` |
| 8 | Tab Tuyến | Tap | Về danh mục | `SCR-M01-001` |
| 6 | Màn hình | Mở/làm mới | Đọc Published Route; thay local view khi thành công | Reload list |
| 9 | Ô tìm kiếm | Gõ / xóa chữ | Lọc danh sách ngay trên máy; lần gõ đầu tính là du khách đang tương tác (Mila thôi mời Gợi ý tuyến, MAS-B-008) | State update |
| 10 | Nút "Xóa tìm kiếm" | Tap | Xóa từ khóa, hiện lại mọi tuyến, focus về ô tìm kiếm | State update |

## 6. Screen-level rules

| Rule ID | Rule | Related requirement |
|---|---|---|
| SR-SCR-M01-001-001 | Chỉ tuyến `HOAT_DONG` có `activeContentVersion` hợp lệ được liệt kê và chọn được | BR-M01-002, FR-M01-002 |
| SR-SCR-M01-001-002 | Entry thường yêu cầu chọn ngôn ngữ; entry bằng link QR không bao giờ hiện bước này (dùng ngôn ngữ máy) | US-M01-01, FR-M01-001 |
| SR-SCR-M01-001-003 | M01 là nơi duy nhất ghi `LanguagePreference`; đổi ngôn ngữ không đổi trạng thái package | BR-M01-001 |
| SR-SCR-M01-001-004 | Khi mất nguồn chỉ hiển thị local view, có nhãn dữ liệu cũ, không khẳng định là mới nhất | FR-M01-002 |
| SR-SCR-M01-001-005 | Trường tùy chọn vắng không thay bằng placeholder văn bản; chỉ ảnh lỗi dùng placeholder trung tính | FR-M01-002, FR-M01-003 |
| SR-SCR-M01-001-006 | Màn hình không ghi dữ liệu M03 và không đụng session M02 | BR-M01-010 |
| SR-SCR-M01-001-007 | Mila chỉ hiện trong slot của màn và không che nút, vùng thông báo, toast, dialog hay nội dung; câu cố định của màn giữ nguyên; Mila không đổi hành vi hay dữ liệu của màn và không có nút ẩn | BR-MAS-01, BR-MAS-02, BR-MAS-03, BR-MAS-08, BR-MAS-11 |
| SR-SCR-M01-001-008 | Nút "Gợi ý tuyến" ở đầu màn lơ lửng (CHG-UI-2026-12-08-01) và có vệt sáng quét chéo (T3, design-system §4.3.1a, CHG-AUDIO-2026-12-07-02); chỉ khi có trang trí; không đổi hình, cỡ, bố cục hay hành vi; bấm phát tiếng "tách" (chủ dự án 2026-12-07) | design-system §4.3.1a, BR-M01-019 |

## 7. Linked requirements

| FR ID | How the screen supports it |
|---|---|
| FR-M01-001 | Chọn/đổi `vi`/`en`, control dùng chung |
| FR-M01-002 | Thẻ tuyến, làm mới nguồn, giữ local view khi offline, bỏ tuyến không khả dụng |
| FR-M01-015 | Ô tìm kiếm theo tên tuyến hoặc điểm dừng, dòng điểm dừng khớp, kết quả rỗng (v3.4) |
| FR-M01-013 | `LanguagePreference` được công bố cho M02 |
| FR-MAS-001, FR-MAS-002, FR-MAS-003, FR-MAS-009 | Mascot Mila: slot, phản ứng theo sự kiện, lời thoại theo ngôn ngữ, không đổi hành vi của màn (Spec Mascot) |

## 8. Responsive and accessibility notes

- Định hướng mobile-first: ưu tiên nội dung/action chính, wrap text/tags và stack panels theo chiều rộng thực tế; tránh chiều rộng cố định gây tràn ngang. 360px, 768px và 1280px là kích thước tham khảo để review, không phải hard breakpoint hoặc điều kiện bật/tắt tính năng.
- Review text dài vi/en, zoom, keyboard/focus và error states; không ẩn action nghiệp vụ chỉ vì viewport nhỏ. Bố cục cuối cùng còn chờ UX review.
- Mục tiêu review accessibility: keyboard access, visible focus, semantic labels, trạng thái không chỉ biểu đạt bằng màu, ảnh có văn bản thay thế và reduced motion. Tham khảo WCAG 2.1 AA, touch target khoảng 44×44px và contrast 4.5:1 cho normal text; đây là định hướng cần kiểm chứng trên frontend, không phải tuyên bố đã đạt chuẩn.

## 9. Open questions

| ID | Question | Blocking | Status | Resolution |
|---|---|---|---|---|
| OQ-SCR-M01-001-001 | Thứ tự hiển thị các thẻ tuyến trong danh mục | No | Resolved | Thẻ tuyến sắp theo tên tuyến A→Z theo ngôn ngữ đang chọn. Đây là thứ tự trình bày trung tính, không chấm điểm hay xếp hạng (Spec M01 §4.2). |
| OQ-SCR-M01-001-003 | Cách trình bày bước chọn ngôn ngữ (màn riêng, dialog hay panel) | No | Resolved | Panel chặn toàn trang trước danh mục, hai nút "Tiếng Việt" và "English"; không có lựa chọn bỏ qua. Mỗi nút kèm cờ trang trí, tên nút vẫn là chữ trên nút (quyết định người dùng 2026-11-08). |

## Completion checklist

- [x] Required behavioral controls and feedback are described in the inventory.
- [x] Each input has a validation rule or explicit `None`.
- [x] Behavioral success/failure states in this screen scope are described.
- [x] Navigation screen IDs and requirement references resolve; behavioral mappings follow canonical sources.
- [ ] Final layout, copy, assets and UX choices are signed off.
- [ ] Responsive/accessibility and real interactions are verified on the frontend.
