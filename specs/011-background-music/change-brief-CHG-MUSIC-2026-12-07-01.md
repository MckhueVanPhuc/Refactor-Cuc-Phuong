# Change Brief CHG-MUSIC-2026-12-07-01 — Nhạc nền trên màn du khách

| Trường | Nội dung |
|---|---|
| Change ID | CHG-MUSIC-2026-12-07-01 |
| Trạng thái | **APPROVED** (2026-12-07). Được sửa spec-M01 lên v3.7, spec-M02 lên v3.7, đồng bộ tài liệu dẫn xuất và code theo §4 |
| Người đề xuất | Chủ dự án (chat 2026-12-07: "thêm nhạc nền cho ứng dụng"); agent đề xuất cách làm |
| Người duyệt | Chủ dự án (chat 2026-12-07: "duyệt, vẫn chọn chạy cả M01, M02"; giữ D2 mặc định bật trên cả M02) |
| Ngày duyệt | 2026-12-07 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.6 → v3.7) và [spec-M02](../../docs/spec/spec-M02.md) (v3.6 → v3.7). Thêm FR-M01-016, BR-M01-018, SC-M01-012; BR-M02-027, SC-M02-020. **Chỉ frontend. Không đổi contract, không đổi dữ liệu canonical, không cần migration** |
| Liên quan | SCR-M01-004 Cài đặt (công tắc "Hiệu ứng chuyển động", spec-Mascot BR-MAS-21); BR-M02-016, BR-M02-026 (audio/video của điểm tham quan); spec-Mascot BR-MAS-08 |

## 1. Source

Chủ dự án, chat 2026-12-07: thêm nhạc nền cho ứng dụng. Trả lời 4 câu hỏi của agent:

| Câu hỏi | Chủ dự án chọn |
|---|---|
| Phát ở màn nào | Mọi màn du khách M01 + M02 (không gồm M03 quản trị) |
| Mặc định | Bật, phát sau lần chạm đầu tiên |
| Nút điều khiển | Chỉ trong màn Cài đặt |
| File nhạc | Chủ dự án cung cấp 2026-12-07: `assets/audio/background-music.mp3` (MP3 80 kbps, 1,3 MB) |

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| App du khách không phát âm thanh nào ngoài audio/video của điểm tham quan, và các tệp này chỉ phát khi du khách bấm | Một bản nhạc nền lặp lại trên mọi màn du khách M01/M02. Bắt đầu phát sau lần chạm (hoặc bấm phím) đầu tiên trên trang, vì trình duyệt không cho tự phát âm thanh trước đó |
| Màn Cài đặt có một công tắc "Hiệu ứng chuyển động" | Thêm công tắc "Nhạc nền", đặt ngay dưới công tắc chuyển động, cùng kiểu (design-system §9.5) |
| — | Audio/video của điểm tham quan đang phát → nhạc nền tạm dừng; dừng hết thì nhạc phát tiếp |

## 3. Quyết định đã chốt (2026-12-07)

| # | Quyết định |
|---|---|
| D1 | Phạm vi: mọi route du khách M01/M02 (gồm `/q/{qrIdentifier}`, `/scan`, `/trip/**`). Không phát trên `/admin/**` (M03): sang màn quản trị thì nhạc dừng |
| D2 | Mặc định **bật**. Trình duyệt chặn tự phát, nên nhạc chỉ bắt đầu sau lần tương tác đầu tiên của du khách trên trang (chạm, bấm, phím). Lần chạm đó vẫn làm việc bình thường của nó |
| D3 | Công tắc **"Nhạc nền"** / **"Background music"** chỉ ở màn Cài đặt (SCR-M01-004), dưới công tắc "Hiệu ứng chuyển động". Đầu màn không có nút loa. Bật công tắc là một lần chạm nên nhạc phát ngay |
| D4 | **Ghi nhớ lựa chọn trên máy** (`localStorage`, khóa `cpq.music`, giá trị `on`/`off`): du khách đã tắt thì lần mở sau vẫn tắt. Khác với công tắc chuyển động (không lưu theo BR-MAS-18): đây là tùy chọn của app, không phải sự kiện của Mila. Không gửi đi đâu, không phải entity canonical, không vào IndexedDB của M01/M02 |
| D5 | Tạm dừng nhạc khi: audio/video của điểm tham quan đang phát (dùng tín hiệu sẵn có `holdMascotSignal('media', …)`, đếm theo số tệp); trang bị ẩn (chuyển tab, khóa màn hình); camera quét QR đang mở (để nghe được thông báo của màn quét và không ồn khi đứng quét ngoài rừng) — *agent đề xuất, chủ dự án có thể bỏ*. Hết lý do tạm dừng thì nhạc phát tiếp từ chỗ cũ |
| D6 | Âm lượng cố định thấp (0.3 của âm lượng thiết bị), lặp vô hạn, tăng dần 1 giây khi bắt đầu và giảm dần khi tạm dừng. Không có thanh âm lượng trong app; du khách dùng phím âm lượng của máy |
| D7 | File nhạc: **chủ dự án cung cấp** (AGENTS.md §4, `assets/`), đặt tại `assets/audio/background-music.mp3`. Yêu cầu: MP3, nhạc không lời, có quyền sử dụng cho ứng dụng công khai, **≤ 2 MB** (khoảng 1–2 phút ở 128 kbps, lặp được liền mạch). Agent chỉ được đổi tên, không chỉnh sửa nội dung bản nhạc |
| D8 | **Không đưa nhạc vào precache** của service worker (vite.config.ts `globPatterns` không có `mp3`) để app shell offline không nặng thêm. Hệ quả: khi mất mạng và trình duyệt chưa có file trong HTTP cache, nhạc im lặng, không báo lỗi, app vẫn chạy bình thường |
| D9 | Thiếu file nhạc hoặc không phát được (lỗi tải, trình duyệt chặn) → im lặng, không báo lỗi, công tắc vẫn hiện và giữ trạng thái |
| D10 | Mila không đổi hành vi: nhạc nền không phải "media đang phát" của BR-MAS-08, Mila vẫn nói như cũ. Tài liệu mascot ghi "âm thanh của mascot" là ngoài phạm vi; quy tắc đó vẫn đúng vì nhạc nền không phải của Mila |
| D11 | Mã đặt trong `src/shared/music/` (store + hook + công tắc, theo mẫu `src/shared/motion/`), gắn vào `src/app/App.tsx` qua `pathname` của router; M01/M02 chỉ import qua `src/shared/music/index.ts` |

### Lưu ý cho chủ dự án

- Tài liệu mascot ([MASCOT_PRODUCT_BRIEF.md](../../docs/mascot/MASCOT_PRODUCT_BRIEF.md)) ghi: *"Ngoài rừng, âm thanh làm phiền người khác và động vật."* Với lựa chọn "mặc định bật trên cả màn M02", du khách đang đi tuyến trong rừng sẽ nghe nhạc ra loa ngoài trừ khi tự tắt. D5 (tạm dừng khi mở camera) giảm bớt phần nào. Nếu muốn an toàn hơn, có thể đổi D2 thành "mặc định bật ở M01, tự tắt khi vào phiên thực địa M02".
- Công tắc chỉ ở Cài đặt nên đang đi tuyến (màn M02) muốn tắt nhạc thì phải rời màn tuyến sang Cài đặt, như công tắc chuyển động (BR-MAS-21).

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md` | v3.7: FR-M01-016 (nhạc nền trên màn du khách và công tắc ở Cài đặt), BR-M01-018 (D1–D4, D6, D8, D9), SC-M01-012, change notes |
| `docs/spec/spec-M02.md` | v3.7: BR-M02-027 (tạm dừng nhạc nền khi audio/video phát và khi camera mở), SC-M02-020, change notes |
| `screens/screen-spec/M01/screen-spec-SCR-M01-004.md` | Hàng công tắc "Nhạc nền", bảng copy |
| `docs/design/design-system.md` | §9.5: công tắc thứ hai cùng kiểu |
| `assets/audio/background-music.mp3` | File nhạc **do chủ dự án cung cấp** |
| `src/shared/music/**` | Store, hook phát nhạc, công tắc, test, test kiến trúc |
| `src/app/App.tsx` | Gắn trình phát theo `pathname` |
| `src/modules/m01/offline-package/OfflinePage.tsx` | Đặt công tắc dưới công tắc chuyển động |
| `src/modules/m02/content/MediaList.tsx`, `src/modules/m02/scanner/**` (chỉ chỗ mở/đóng camera) | Không cần sửa nếu dùng được tín hiệu sẵn có; chỉ thêm tín hiệu "camera đang mở" nếu D5 được giữ |
| `src/shared/mascot/dialogue/catalog.ts` hoặc i18n M01 | Nhãn công tắc |

## 5. Copy (i18n)

| Tình huống | Tiếng Việt | English |
|---|---|---|
| Nhãn công tắc | Nhạc nền | Background music |
| Câu phụ dưới nhãn | Phát nhạc nhẹ khi dùng ứng dụng | Play soft music while using the app |

## 6. Kiểm thử chấp nhận

1. Lần đầu mở app (chưa từng chọn): chưa có âm thanh; chạm bất kỳ đâu thì nhạc bắt đầu, tăng dần.
2. Tắt công tắc ở Cài đặt → nhạc dừng; tải lại trang → vẫn tắt, chạm màn hình cũng không phát. Bật lại → phát ngay.
3. Mở `/admin` → không có nhạc.
4. Ở màn nội dung điểm tham quan, bấm phát audio → nhạc nền tạm dừng; dừng audio → nhạc phát tiếp.
5. Mở camera quét QR → nhạc tạm dừng; đóng camera → phát tiếp (nếu giữ D5).
6. Chuyển tab / khóa màn hình → nhạc dừng; quay lại → phát tiếp.
7. Xóa file nhạc hoặc mất mạng khi chưa có cache → không lỗi, không thông báo, app chạy bình thường.
8. Công tắc có `role="switch"`, `aria-checked`, vùng chạm ≥ 44 px; không cuộn ngang ở 280–430 px.
