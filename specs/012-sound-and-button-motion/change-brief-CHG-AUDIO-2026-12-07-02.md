# Change Brief CHG-AUDIO-2026-12-07-02 — Âm lượng nhạc, hiệu ứng âm thanh, hiệu ứng nút

| Trường | Nội dung |
|---|---|
| Change ID | CHG-AUDIO-2026-12-07-02 |
| Trạng thái | **APPROVED** (2026-12-07). Được sửa spec-M01 lên v3.8, spec-M02 lên v3.8, đồng bộ tài liệu dẫn xuất và code theo §4 |
| Người đề xuất | Chủ dự án (chat 2026-12-07: tăng âm lượng nhạc, thêm âm thanh cho thao tác/kết quả, hai hiệu ứng nút); agent nghiên cứu và đề xuất chỗ áp dụng |
| Người duyệt | Chủ dự án (chat 2026-12-07: "1. đồng ý 2. Giữ 3. Gộp chung 4. B 5. Theo bạn đề xuất. Có giữ 6. … tạo PR mới") |
| Ngày duyệt | 2026-12-07 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.7 → v3.8) và [spec-M02](../../docs/spec/spec-M02.md) (v3.7 → v3.8); hình thức trong [design-system](../../docs/design/design-system.md). Sửa BR-M01-018; thêm FR-M01-017, BR-M01-019, SC-M01-013; BR-M02-028, SC-M02-021. **Chỉ frontend. Không đổi contract, không đổi dữ liệu, không cần migration** |
| Liên quan | CHG-MUSIC-2026-12-07-01 (PR #104); design-system §4.3.1 (T3), §4.3.2 (ngân sách hiệu năng), §9.5; spec-Mascot (Mila không có âm thanh) |

## 1. Source

Chủ dự án, chat 2026-12-07, ba yêu cầu: (1) âm lượng nhạc nền 30% quá nhỏ (file gốc đã được giảm âm lượng), đề xuất 80–90%; (2) hiệu ứng âm thanh cho thao tác quan trọng và kết quả (màn kết thúc có pháo hoa lá nhưng chưa có âm thanh), ít chỗ, không làm rối; (3) hai hiệu ứng nút "Floating / Bobbing" và "Shine Sweep", không áp đại trà. Agent đề xuất, chủ dự án chọn như bảng §3.

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| Nhạc nền âm lượng 0.3 | Âm lượng **0.67** (D11) |
| Công tắc "Nhạc nền" chỉ điều khiển nhạc | Công tắc đổi tên **"Âm thanh"** / **"Sound"**, điều khiển cả nhạc nền lẫn hiệu ứng âm thanh. Giữ lựa chọn đã lưu (khóa `cpq.music`) |
| Không có hiệu ứng âm thanh | 5 hiệu ứng ngắn, tạo bằng Web Audio API (không có file âm thanh) |
| Nút không có chuyển động lặp | 5 nút (D11) có hiệu ứng lơ lửng và/hoặc vệt sáng (T3 trang trí) |

## 3. Quyết định đã chốt (2026-12-07)

| # | Quyết định |
|---|---|
| D1 | Âm lượng nhạc nền 0.85 (chủ dự án chọn 85%). Trong lúc phát âm thanh ăn mừng, nhạc nền nhỏ xuống tạm thời rồi trở lại |
| D2 | Hiệu ứng âm thanh S1–S5 (giữ cả 5): **S1** "ting" khi quét trong app mở được nội dung hoặc ghi được lượt ghé; **S2** đoạn ăn mừng ~1,8 s khi màn kết thúc chạy ăn mừng (chuyến hoàn tất, vừa bấm Kết thúc); **S3** "bụp" trầm khi mã quét không hợp lệ; **S4** "pop" khi tải tuyến về máy xong (du khách bấm Tải/Cập nhật); **S5** "tách" nhẹ khi bấm "Bắt đầu" ở chi tiết tuyến và khi bấm nút mở camera quét (nút "Quét QR" ở thanh tab, màn đi tuyến, màn Quét) |
| D3 | Không có âm thanh ở chỗ khác: thanh tab (trừ nút Quét QR), VI/EN, chip lọc, thẻ tuyến, hộp thoại, chạm Mila (spec-Mascot: Mila không có âm thanh). Mở trang từ link QR bằng camera điện thoại: không có âm thanh |
| D4 | **Gộp một công tắc**: "Âm thanh" ở Cài đặt điều khiển cả nhạc nền và hiệu ứng âm thanh; mặc định bật; ghi nhớ trên máy như BR-M01-018 |
| D5 | Hiệu ứng âm thanh không phát khi: công tắc tắt, trang ẩn, audio/video thuyết minh đang phát, chưa có tương tác đầu tiên (trình duyệt chặn). Không phụ thuộc cờ Mila hay công tắc chuyển động |
| D6 | **Tạo âm bằng Web Audio API** (chủ dự án chọn phương án B): không có file, chạy được offline, không thêm vào precache. Lỗi hoặc trình duyệt không hỗ trợ → im lặng. Lưu ý: trên iPhone, Web Audio im khi bật công tắc im lặng của máy |
| D7 | Hiệu ứng **lơ lửng**: nút lên xuống 5 px theo trục Y, phóng 1,5%, chu kỳ 2,5 s, ease-in-out, lặp. **Không** đổi bóng (design-system §4.3.2 cấm animate `box-shadow`). Dùng thuộc tính `translate`/`scale` riêng để không đè hiệu ứng nhấn (`transform`) |
| D8 | Hiệu ứng **vệt sáng**: dải sáng màu giấy (`--color-paper`) độ đậm 35% bằng `linear-gradient`, `::after`, quét chéo trái → phải trong 1,2 s rồi nghỉ 4 s; nút `overflow: hidden` để vệt sáng nằm trong bo góc |
| D9 | Cả hai là **T3 trang trí**: chỉ chạy khi `data-decor="on"` (tắt khi giảm chuyển động, công tắc "Hiệu ứng chuyển động" tắt, tiết kiệm dữ liệu, máy yếu); dừng khi nút bị khóa. Không đổi màu, cỡ, chữ, bo góc, bố cục hay hành vi bấm |
| D10 | Áp dụng: **"Bắt đầu"** (chi tiết tuyến SCR-M01-003) — vệt sáng; **"Gợi ý tuyến"** (danh mục SCR-M01-001) — vệt sáng; **"Quét QR"** (màn đi tuyến SCR-M02-001, khi chưa quét đủ) — lơ lửng; **"Gợi ý tuyến tiếp theo"** (màn kết thúc SCR-M02-003) — lơ lửng + vệt sáng, chỉ bắt đầu sau khi ăn mừng xong. Mỗi màn tối đa một nút có hiệu ứng |

### Điều chỉnh sau khi thử trên điện thoại (chủ dự án 2026-12-07)

| # | Quyết định (thay phần tương ứng ở trên) |
|---|---|
| D11 | Âm lượng nhạc nền **0.67** (thay 0.85 của D1). Vệt sáng **mỗi 4 s một lượt**, quét **1,5 s** (thay 1,2 s rồi nghỉ 4 s của D8). Thêm vệt sáng cho **"Xem tuyến phù hợp"** (SCR-M01-002). Nút **"Bắt đầu"** thêm **lơ lửng** (giữ vệt sáng) và viền đổi từ amber sang trắng/xám mờ (`--color-paper` 28%, như ô "Gói tải trước"). Thêm tiếng **"tách"** cho "Gợi ý tuyến" (danh mục), "Xem tuyến phù hợp" và "Tải về" (ô gói ở chi tiết tuyến và hộp thoại cần tải trước). Danh sách D10 thành năm nút |

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md` | v3.8: BR-M01-018 (0.67, công tắc "Âm thanh"), FR-M01-017, BR-M01-019, SC-M01-013, §7, §11, change notes |
| `docs/spec/spec-M02.md` | v3.8: BR-M02-028, SC-M02-021, change notes |
| `screens/screen-spec/M01/screen-spec-SCR-M01-004.md` | Công tắc đổi tên "Âm thanh" |
| `screens/screen-spec/M01/screen-spec-SCR-M01-001.md`, `-003.md`; `screens/screen-spec/M02/screen-spec-SCR-M02-001.md`, `-003.md`, `-005.md` | Ghi chú hiệu ứng nút và âm thanh của màn |
| `docs/design/design-system.md` | §4.3.1 hai hiệu ứng nút (T3) và token; §9.5 công tắc "Âm thanh"; mục âm thanh |
| `src/shared/ui/tokens.css` | Token chuyển động nút |
| `src/shared/music/**` | Âm lượng, giảm nhạc tạm thời, hiệu ứng âm thanh, công tắc đổi tên, test |
| `src/shared/motion/ButtonFx.module.css`, `src/shared/motion/index.ts` | Lớp CSS dùng chung cho hai hiệu ứng nút |
| `src/modules/m01/route-detail/StartPanel.tsx`, `StartPanel.module.css`, `PackagePanel.tsx`, `OfflineDecisionDialog.tsx`, `src/modules/m01/recommendation/RecommendPage.tsx`, `screens/screen-spec/M01/screen-spec-SCR-M01-002.md`, `src/modules/m01/catalog/CatalogPage.tsx`, `src/modules/m01/layout/TabBar.tsx`, `src/modules/m01/offline-package/mascotSignals.ts` | Gắn âm thanh/hiệu ứng |
| `src/modules/m02/session/TripPage.tsx`, `src/modules/m02/scan/ScanPage.tsx`, `src/modules/m02/scan/scanSound.ts`, `src/modules/m02/end/EndPage.tsx` | Gắn âm thanh/hiệu ứng |
| Test liên quan | Cập nhật theo tên công tắc mới |

## 5. Copy (i18n)

| Tình huống | Tiếng Việt | English |
|---|---|---|
| Nhãn công tắc (thay "Nhạc nền") | Âm thanh | Sound |
| Câu phụ | Nhạc nền và tiếng phản hồi khi thao tác. | Background music and feedback sounds. |

## 6. Kiểm thử chấp nhận

1. Nhạc nền nghe rõ hơn (0.67); khi màn kết thúc ăn mừng, nhạc nhỏ xuống rồi trở lại.
2. Quét mã đúng trong app → "ting"; mã không hợp lệ → "bụp"; tải tuyến xong → "pop"; bấm "Bắt đầu" và nút mở camera → "tách"; kết thúc chuyến hoàn tất → đoạn ăn mừng cùng lá rơi.
3. Tắt "Âm thanh" → không nhạc, không hiệu ứng âm thanh; tải lại vẫn tắt.
4. Đang phát audio thuyết minh → không có hiệu ứng âm thanh.
5. Bốn nút ở D10 có hiệu ứng; tắt "Hiệu ứng chuyển động" hoặc bật giảm chuyển động → đứng yên; không nút nào khác có hiệu ứng.
6. Bấm nút có hiệu ứng vẫn co lại như cũ; không xê dịch bố cục; vệt sáng không tràn khỏi bo góc.
