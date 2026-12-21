# Báo cáo Kiểm thử & Thẩm định Hệ thống (Test Report) — Cúc Phương Quest

| Thuộc tính | Giá trị |
|---|---|
| **Dự án** | Cúc Phương Quest (`Refactor-Cuc-Phuong`) |
| **Phiên bản mã kiểm chứng** | `main` @ `e239484` (20/12/2026) · Hồi quy `BUG-029` tại `7a7bcc4` / PR `#128` (21/12/2026) |
| **Môi trường Production** | <https://cuc-phuong-innovation.vercel.app/> (Single Vercel Project + Single Supabase Cloud Project) |
| **Bảng kịch bản AC & Nhật ký Bug (Excel)** | [test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx) *(61 kịch bản AC · 2 vòng test · 29 bug thực tế & commit sửa lỗi)* |
| **Báo cáo chi tiết từng gói Spec-Kit** | [001 (M01)](../specs/001-m01-route-planning-preparation/validation-report.md) · [002 (M02)](../specs/002-m02-field-quest-experience/validation-report.md) · [003 (M03)](../specs/003-m03-operations-content-administration/validation-report.md) · [004 (AI)](../specs/004-ai-translation/validation-report.md) · [005 (Mascot)](../specs/005-visitor-mascot/validation-report.md) · [006 (Motion)](../specs/006-visitor-motion/validation-report.md) · [015 (Park Map)](../specs/015-park-map/validation-report.md) · [Hiệu năng & SLO](operations/performance-report-2026-12-08.md) |

---

## 1. Chiến lược & Phạm vi Kiểm thử

Hệ thống áp dụng chiến lược kiểm thử đa tầng bám sát đặc tả nghiệp vụ (`docs/spec/`) và 118 tiêu chí chấp nhận dữ liệu ([data/08-data-acceptance-criteria.md](../data/08-data-acceptance-criteria.md)):

1. **Kiểm tra tĩnh & Quy ước thiết kế (`typecheck` + `lint`):** TypeScript strict (`tsc -b --noEmit`) và bộ kiểm tra design token tự động (`tokens.lint.test.ts`) cấm viết tay mã màu hoặc giá trị pixel ngoài `tokens.css`.
2. **Unit, Component & Architecture Guard Tests (`Vitest` + `Testing Library` + `fake-indexeddb`):** Kiểm thử logic nghiệp vụ, state machine của rái cá Mila, lưu trữ offline Dexie/IndexedDB, đồng bộ phiên, ranh giới module và ràng buộc quyền riêng tư (như `noDataEffect.test.ts` đảm bảo bản đồ/GPS không ghi hay gửi tọa độ).
3. **Database & Backend Contract Tests (`pgTAP` + `Deno test` + Contract suite):** Kiểm thử 16 SQL migration, triggers kiểm tra dữ liệu hai mức (lưu nháp vs xuất bản), phân quyền RLS, hàm RPC tạo `JourneySnapshot` atomic và 4 Edge Functions (`admin-accounts`, `session-intake`, `translate`, `health`).
4. **End-to-End Browser Tests (`Playwright`):** 65 file E2E kiểm thử luồng người dùng trên trình duyệt Chromium thực tế qua 5 project giả lập (`m01`, `m02`, `m02-cam-evil`, `m03`, `park-map` — bao gồm giả lập camera quét QR bằng luồng video `.y4m`, giả lập mất mạng `setOffline(true)` và giả lập định vị GPS) cùng 3 project tích hợp trên stack Supabase thật (`m01/m02/m03-local-stack`).
5. **Kiểm thử Thủ công 2 vòng trên Thiết bị thật & Production:** Kiểm thử trực tiếp trên điện thoại iOS Safari, Android Chrome và Desktop trên môi trường Production Vercel, ghi nhận lỗi thực tế (Lần 1), khắc phục qua Pull Request/commit trên GitHub và kiểm thử hồi quy (Lần 2).

---

## 2. Kết quả Kiểm thử Tự động (Automated Test Results)

### 2.1 Cổng CI & E2E kiểm chứng tại commit `e239484` (20/12/2026) và hồi quy `BUG-029` (`7a7bcc4`, 21/12/2026)

Môi trường chạy: Windows 11, Node.js `v24.16.0`, npm `11.13.0`, Playwright Chromium `1.64.1`.

| Cổng kiểm tra | Lệnh thực thi | Kết quả | Chi tiết số lượng |
|---|---|---|---|
| **Typecheck** | `npm run typecheck` | **PASS** (`exit 0`) | 0 lỗi kiểu trên toàn bộ `src/` và `e2e/` |
| **Design Token Lint** | `npm run lint` | **PASS** (`exit 0`) | **886 / 886** kiểm tra CSS/token đạt |
| **Unit & Component** | `npm run test` (Vitest) | **PASS** (`exit 0`) | **214 file pass** (1 file skip), **2.910 tests pass** \| 133 skipped* |
| **Production Build** | `npm run build` (Vite PWA) | **PASS** (`exit 0`) | Bundle sạch, Service Worker `generateSW` precache **130 mục (5.883,96 KiB)** |
| **E2E (Full 5 projects, baseline `33e2def`)** | `npx playwright test --workers=2` | **210/211 PASS** | 210 pass, 46 skipped*, 1 ca chập chờn do tải song song (`US-MAP-01.6`) |
| **E2E Park Map (chạy riêng)** | `npx playwright test --project=park-map --workers=1` | **PASS** (`exit 0`) | **12 / 12 tests pass** (gồm cả `US-MAP-01.6`) → tổng cộng **211 / 211 E2E active PASS** |
| **E2E Hồi quy `BUG-028` (sau sửa)** | `npx playwright test e2e/m01/offline-package.spec.ts e2e/m01/motion-critters.spec.ts --project=m01 --workers=1` | **PASS** (`exit 0`) | **12 / 12 tests pass** (xác nhận dialog xóa gói giữ `position: fixed` phủ kín viewport, không đẩy UI và vẫn giữ `position: relative` trên `ForestCritters`) |
| **CI & E2E Hồi quy `BUG-029` (`7a7bcc4`, 21/12)** | `npm run ci` + `npx playwright test e2e/m01/no-horizontal-scroll.spec.ts e2e/m02/end.spec.ts e2e/m02/mascot-layout.spec.ts e2e/m01/mascot-motion.spec.ts --workers=2` | **PASS** (`exit 0`) | **888 / 888** token lint, toàn bộ Vitest (kèm `useAutoHideHeader.test.tsx`), `vite build` (130 mục precache, 5.885,75 KiB) và **19 / 19 E2E pass** (xác nhận màn kết thúc 360 px tên tuyến dài không tràn ngang và thanh header M01/M02 tự ẩn/hiện khi cuộn) |

*\*Ghi chú về các ca `skipped`:* 133 ca trong Vitest (`supabaseAdminApi.contract.local.test.ts`) và 46 ca trong Playwright (`*.local.spec.ts`) là nhóm test tích hợp yêu cầu biến cờ `M03_LOCAL_STACK=1` / `PW_LOCAL_STACK=1` nối vào container Docker Supabase local; nhóm này được chạy riêng trong job `local-stack` của GitHub Actions CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) và đợt kiểm định backend dưới đây.

### 2.2 Kiểm thử Tích hợp Backend, Database & Chịu tải ([performance-report-2026-12-08.md](operations/performance-report-2026-12-08.md))

| Hạng mục | Công cụ / Lệnh | Kết quả | Chỉ số ghi nhận |
|---|---|---|---|
| **SQL Schema, Trigger & RLS** | `supabase test db` (pgTAP) | **PASS** | **15 file, 676 / 676 tests pass** |
| **Edge Functions Unit** | `deno test supabase/functions` | **PASS** | **41 / 41 tests pass**, 0 failed |
| **M03 Supabase Contract** | `M03_LOCAL_STACK=1 vitest` | **PASS** | **114 pass** (19 skip có chủ đích theo phạm vi) |
| **E2E trên Stack Supabase thật** | `PW_LOCAL_STACK=1 playwright` | **PASS** | `m03-local-stack`: **68 pass** · `m01-local-stack`: **5/5 pass** · `m02-local-stack`: **9/9 pass** |
| **Benchmark nghiệp vụ cốt lõi** | Bộ dữ liệu 10 tuyến × 30 điểm × 20 QR | **PASS** | `lookup_qr` p95 = **13,7 ms** (mục tiêu ≤ 300 ms); `publish_unit` p95 = **1.097 ms** (≤ 5.000 ms) |
| **Load Test chịu tải** | 20 → 35 → 50 VU (~80.000 requests / 3 phút) | **PASS** | **0% lỗi** trên cả 5 endpoint, DB pool tối đa **21/100** kết nối |

---

## 3. Ma trận Kiểm thử theo Acceptance Criteria & Nhật ký Sửa lỗi (Excel)

Toàn bộ kịch bản kiểm thử ánh xạ tới Acceptance Criteria (`FR-*`, `BR-*`, `SC-*`, `DAC-*`, `SCR-*`), kết quả **Test Lần 1**, mã **Bug đã ghi nhận**, **Commit sửa lỗi trên GitHub** và kết quả **Retest Lần 2** được lập chi tiết trong file Excel đính kèm:

👉 **[docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx)** *(gồm 3 sheet: `1_Tong_Quan_Kiem_Thu`, `2_Kich_Ban_Test_AC`, `3_Nhat_Ky_Bug_Fix`)*

### 3.1 Tổng hợp kết quả 2 vòng kiểm thử theo Module

| Module / Hạng mục | Tổng số TC | Lần 1: PASS | Lần 1: FAIL (Có Bug) | Tỷ lệ Pass Lần 1 | Lần 2 (Retest): PASS | Lần 2: FAIL | Tỷ lệ Pass Lần 2 |
|---|---:|---:|---:|---:|---:|---:|---:|
| **M01 — Route Planning & Preparation** | 12 | 5 | 7 | 41,7% | **12** | 0 | **100,0%** |
| **M02 — Field Quest Experience** | 14 | 6 | 8 | 42,9% | **14** | 0 | **100,0%** |
| **M03 — Operations & Content Administration** | 13 | 7 | 6 | 53,8% | **13** | 0 | **100,0%** |
| **AI Integration — Dịch theo yêu cầu (M03)** | 3 | 3 | 0 | 100,0% | **3** | 0 | **100,0%** |
| **Mascot Mila, Chuyển động & Âm thanh** | 7 | 4 | 3 | 57,1% | **7** | 0 | **100,0%** |
| **Park Map — Bản đồ VQG Cúc Phương** | 8 | 4 | 4 | 50,0% | **8** | 0 | **100,0%** |
| **PWA Offline, Hiệu năng & Vận hành Cloud** | 4 | 1 | 3 | 25,0% | **4** | 0 | **100,0%** |
| **TỔNG CỘNG TOÀN HỆ THỐNG** | **61** | **30** | **31** | **49,2%** | **61** | **0** | **100,0%** |

### 3.2 Thống kê 29 Bug thực tế đã phát hiện, khắc phục & đóng (Closed)

| Mức độ (Severity) | Số lượng | Đã sửa & Retest PASS | Tồn đọng | Các lỗi điển hình đã xử lý (chi tiết xem Sheet `3_Nhat_Ky_Bug_Fix`) |
|---|---:|---:|---:|---|
| **Critical** | 1 | **1** | 0 | `BUG-003` (`405abfc`): Biến `VITE_QR_PUBLIC_BASE_URL` trên Vercel dính ký tự Tab trắng có nguy cơ làm hỏng link in trên tem QR thật. |
| **High** | 4 | **4** | 0 | `BUG-002` (`bcdf3e0`): `setState` sau unmount ở `/q/{id}` & `/trip`; `BUG-004` (`159d465`): `supabase-js` xóa `#access_token` trước khi trang khôi phục mật khẩu lazy mount; `BUG-013` (`ed330a3`): hiện 2 thông báo mâu thuẫn & 2 hình Mila khi quét QR lúc mất mạng chưa tải gói; `BUG-024` (`428ca59`): mất placeholder `{fontstack}/{range}` làm bản đồ offline không nạp được chữ tiếng Việt. |
| **Medium** | 15 | **15** | 0 | `BUG-005` (`ef4f344`): mất xuống dòng bài giới thiệu QR trên điện thoại; `BUG-008` (`7518e17`, `eb34292`): vỡ cột bảng Nhật ký hệ thống & lệch dòng trường song ngữ M03; `BUG-009` (`4473920`, `a4a6abf`): Mila nói đè khi phát 2 tệp audio & mất Mila khi bấm Back nhanh; `BUG-010` (`195acb0`): trượt ngang trang trên màn hẹp; `BUG-012` (`244dc5a`): thiếu nút VI/EN trên lớp phủ máy quét; `BUG-014` (`8258bc0`): nút "Thử lại" khi bị chặn camera; `BUG-016` (`ddeacf3`): khó đọc chữ và thiếu ảnh điểm dừng ở màn Kết thúc chuyến; `BUG-019` (`a34bb53`): loại trừ bắt buộc nhãn Hướng dẫn viên; `BUG-021` (`eeaf8ad`): lộ 19 biến `VITE_VERCEL_*` trong bundle; `BUG-025` (`c2f59dd`): pin bản đồ bị bottom sheet che khuất; `BUG-026` (`2f8a8e8`): trải nghiệm GPS ngoài Vườn & hướng dẫn mở quyền iOS/Android; `BUG-028` (`e239484`): hộp thoại xác nhận xóa gói tải trước ở màn Cài đặt bị ghi đè `position: relative`, tụt xuống dưới thẻ tuyến và đẩy UI xuống; `BUG-029` (`7a7bcc4`, PR `#128`): vỡ tràn ngang toàn màn Kết thúc chuyến ở 360 px với tên tuyến dài (`"In the Footsteps of the Ancients"`) do `.result` thiếu `grid-template-columns: minmax(0, 1fr)` và bổ sung thanh header tự ẩn khi cuộn xuống / hiện lại khi cuộn lên trên toàn bộ màn M01/M02. |
| **Low (UX)** | 9 | **9** | 0 | `BUG-006` (`6ee6095`) & `BUG-007` (`7932d39`): rớt dòng thẻ tuyến ở 375 px và nút Download tiếng Anh ở 393 px; `BUG-011` (`PR #86`), `BUG-015` (`2b6b6da`), `BUG-017` (`c4df539`), `BUG-018` (`814b011`), `BUG-022` (`7757207`), `BUG-023` (`eb0f78e`), `BUG-027` (`b8137e9`). |
| **Tổng cộng** | **29** | **29** | **0** | **100% lỗi đã được sửa và khóa bằng unit/E2E test hồi quy.** |

---

## 4. Kết quả Kiểm thử Thiết bị thật & Production (Android / iOS)

Phần này tổng hợp ngắn gọn kết quả kiểm thử thủ công thực tế đã trình bày chi tiết tại [docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx):

- **Thiết bị & trình duyệt đã kiểm thử trên Production (<https://cuc-phuong-innovation.vercel.app/>):**
  - Điện thoại iPhone (iOS Safari, khung nhìn hẹp 375 px – 393 px) và điện thoại Android (Chrome, khung nhìn 360 px – 412 px) qua cả kết nối 4G/Wi-Fi lẫn **Chế độ máy bay (Airplane Mode — 100% Offline)**.
  - Máy tính Desktop Chrome cho toàn bộ quy trình biên tập, dịch AI, xem lại & xuất bản, in tem QR, đóng/mở khẩn cấp, báo cáo và nhật ký M03.
- **Kết quả theo hành trình thực tế sau vòng Retest (Lần 2 — 61/61 PASS):**
  - **Trước chuyến đi (M01):** Hiển thị cân đối không cuộn ngang từ 320–412 px; lọc gợi ý & tìm kiếm tuyến mượt; tải gói offline hoàn tất và cho phép bắt đầu chuyến ngay cả khi đang bật Chế độ máy bay.
  - **Thực địa & Khách tự do (M02 + Mila + Âm thanh):** Quét tem QR thật bằng máy quét trong app (online & offline) và bằng camera gốc của điện thoại (`/q/{id}`); xử lý rõ ràng khi người dùng từ chối quyền camera hoặc mất sóng chưa tải gói; âm lượng nhạc nền (0.67) và tiếng phản hồi Web Audio vừa vặn trên loa điện thoại; tự đồng bộ phiên ẩn danh ngay khi có mạng lại.
  - **Bản đồ VQG Cúc Phương (Park Map v1.6):** Nạp bản đồ Hybrid toàn Việt Nam khi online và tự chuyển sang `cuc-phuong.pmtiles` đầy đủ dấu tiếng Việt khi offline (0 request ra ngoài); chọn điểm dừng không bị bottom sheet che pin; định vị GPS cục bộ có hộp thoại Mila hỏi lần đầu và hướng dẫn bật lại quyền theo đúng iOS Safari / Android.
  - **Hiệu năng Production (Google PageSpeed Insights đo chính thức trên URL Production — [báo cáo §11.2](operations/performance-report-2026-12-08.md)):**
    - Hiệu suất Mobile: **95 – 98 / 100** (Danh mục `98`, Chi tiết tuyến `97`, Gợi ý tuyến `95`) · Desktop: **100 / 100**.
    - Hỗ trợ tiếp cận (Accessibility): **100** · Phương pháp hay nhất (Best Practices): **100** · SEO: **100**.

---

## 5. Phản hồi Người dùng thật (Real User Feedback)

### 5.1 Phương pháp thu thập & Kịch bản trải nghiệm

- **Thời gian thực hiện:** Góp ý của giảng viên: 11/11/2026 (Thầy Phạm Văn Chiến) và 09/12/2026 (Thầy Trần Nguyên Lân) · Người dùng thật trải nghiệm: 06/12/2026 (Dương) và 20/12/2026 (Hà).
- **Hình thức:** Trải nghiệm trực tiếp trên website Production (<https://cuc-phuong-innovation.vercel.app/>); giảng viên và người dùng thật đều trải nghiệm trên điện thoại cá nhân. Người dùng thật quét tem QR mẫu của tuyến *"Theo dấu người xưa"*, thử chế độ mất mạng, bản đồ Cúc Phương và rái cá Mila.
- **Các tác vụ yêu cầu người dùng thực hiện:**
  1. Chọn ngôn ngữ, lọc gợi ý để tìm tuyến phù hợp và đọc cảnh báo an toàn.
  2. Tải gói offline, bật chế độ máy bay, bắt đầu chuyến đi và quét mã QR.
  3. Mở Bản đồ VQG Cúc Phương, tìm điểm vừa quét và thử định vị.
  4. Kết thúc chuyến đi và xem màn tổng kết.

### 5.2 Đối tượng tham gia thử nghiệm

| Mã | Nhóm đối tượng / Vai trò | Thiết bị & Trình duyệt | Luồng trải nghiệm |
|---|---|---|---|
| **U01** | Giảng viên — Thầy Phạm Văn Chiến (11/11/2026) | Điện thoại cá nhân | Du khách M01–M02, Gợi ý tuyến |
| **U02** | Giảng viên — Thầy Trần Nguyên Lân (09/12/2026) | Điện thoại cá nhân | Du khách M01–M02, Park Map |
| **U03** | Người dùng thật — Hà (20/12/2026) | Điện thoại cá nhân | Toàn trình M01 → M02, Offline & Park Map |
| **U04** | Người dùng thật — Dương (06/12/2026) | Điện thoại cá nhân | Toàn trình M01 → M02 & Mila |

### 5.3 Tổng hợp đánh giá định lượng (Thang điểm 1 – 5)

| Tiêu chí đánh giá | N | Điểm TB (/5) | Ghi chú nhanh |
|---|---:|---:|---|
| 1. Dễ hiểu & dễ thao tác ngay lần đầu mở web (không cần cài app) | 2 | 5.0 / 5 | Cả 2 người thấy dễ hiểu, dễ dùng. |
| 2. Trải nghiệm tải gói & quét mã QR khi không có mạng (Offline) | 1 | 5.0 / 5 | Quét được khi mất mạng; điểm không có sóng cần tải gói trước. |
| 3. Tính hữu ích của Bản đồ Cúc Phương (Park Map) & Rái cá Mila | 2 | 5.0 / 5 | Bản đồ có ích vì cho biết vị trí và khoảng cách tới các điểm; U04 thích Mila nhất; U03 muốn Mila có thêm chức năng cho chuyến đi. |
| 4. Tốc độ phản hồi, thẩm mỹ giao diện & độ rõ ràng của nội dung | 2 | 4.5 / 5 | Giao diện dễ nhìn, màu sắc đẹp; U04 thấy hơi nhiều chữ. |
| 5. Mức độ sẵn sàng sử dụng thực tế nếu đi VQG Cúc Phương | 1 | 5.0 / 5 | U03 sẽ giới thiệu cho bạn bè khi đi Cúc Phương. |

### 5.4 Trích dẫn nhận xét thực tế (Direct Quotes)

- **Từ Giảng viên (U01 — Thầy Phạm Văn Chiến):**
  > *"Giao diện chưa đồng đều khi chuyển VI/EN (chỗ 2 dòng, chỗ 1 dòng). Gợi ý tuyến cần chọn được nhiều tag. Mỗi tuyến phải chọn 1 trong 2: bắt buộc có hướng dẫn viên hoặc tự đi được. Ngoài khám phá tuyến, người dùng còn thiếu động lực tương tác."*
- **Từ Giảng viên (U02 — Thầy Trần Nguyên Lân):**
  > *"Trên cung đường, người dùng cần biết mình đang đến điểm nào và xung quanh có gì. Nên có bản đồ trong chuyến đi, định vị theo tọa độ các điểm, hiển thị tất cả điểm tham quan và vị trí các QR để chọn tuyến tốt hơn."*
- **Từ Người dùng thật (U03 — Hà):**
  > *"Thích nhất việc web hỗ trợ người dùng biết vị trí cụ thể giữa các mốc tham quan/check-in. Bản đồ có ích khi cho biết du khách đang ở vị trí nào và các điểm khám phá bao xa; tuy nhiên trợ lý Mila nên có thêm các công dụng phù hợp hơn với chuyến đi, ví dụ gợi ý quãng đường phù hợp, hỗ trợ khi bị lạc đường."*
- **Từ Người dùng thật (U04 — Dương):**
  > *"Giao diện cũng dễ dùng. Thích con Mila nhất. Chỉ thấy hơi nhiều chữ, nhưng nếu tự khám phá thì chắc đọc cũng ổn."*

### 5.5 Bảng phân loại góp ý & Hành động xử lý của nhóm

| # | Người góp ý | Nội dung góp ý / Vấn đề ghi nhận | Phân loại | Quyết định & Hành động xử lý của nhóm |
|---|---|---|---|---|
| **FB-01** | U01 — Thầy Phạm Văn Chiến (11/11) | Giao diện không đồng đều khi chuyển VI/EN: cùng một thành phần, bản này 1 dòng, bản kia 2 dòng. Cần kiểm tra từng màn. | UX / Song ngữ | **Đã sửa**, rà từng màn:<br>- Nút Download tiếng Anh rớt dòng ở 393 px → gọn 1 hàng ở cả VI và EN (`BUG-006`, `6ee6095`).<br>- Thẻ tuyến rớt dòng ở 375 px (`BUG-007`, `7932d39`).<br>- Ô nhập VI lệch thấp hơn EN trong editor M03 (`BUG-008`, `7518e17`, `eb34292`).<br>- Thêm nút VI/EN ngay trên máy quét QR (`BUG-012`, `244dc5a`).<br>- Header bản đồ gọn 1 dòng (`BUG-023`, `eb0f78e`).<br>Retest trên thiết bị thật: cân đối, không cuộn ngang từ 320–412 px. |
| **FB-02** | U01 — Thầy Phạm Văn Chiến (11/11) | Gợi ý tuyến cần dựa trên tất cả các trường; người dùng phải chọn được nhiều tag. | Tính năng / Gợi ý tuyến | **Đã sửa:** màn Gợi ý tuyến cho chọn nhiều tag trong 4 nhóm (HOẶC trong cùng nhóm, VÀ giữa các nhóm) và trả về các tuyến thỏa đồng thời mọi nhóm đã chọn; có nút 'Bỏ chọn tất cả' (`CHG-REC-2026-11-28-01`).<br>Sửa lỗi bố cục đi kèm: `BUG-017` (`c4df539`, `e764402`). `TC-M01-04` retest PASS ngày 08/12/2026. |
| **FB-03** | U01 — Thầy Phạm Văn Chiến (11/11) | Thêm trường Hướng dẫn viên; mỗi tuyến chọn 1 trong 2: Bắt buộc có hướng dẫn viên (`GUIDE_REQUIRED`) hoặc Tự đi được (`SELF_GUIDED`). | Tính năng / Dữ liệu tuyến | **Đã sửa:** 'Bắt buộc có hướng dẫn viên' và 'Tự tham quan được' loại trừ nhau; bắt buộc chọn đúng 1 mới được xuất bản. Áp dụng trên giao diện M03, bộ lọc M01 và hàm kiểm tra xuất bản trong Postgres (`BUG-019`, `a34bb53`).<br>`TC-M03-08` retest PASS ngày 30/11/2026. |
| **FB-04** | U01 — Thầy Phạm Văn Chiến (11/11) | Ngoài khám phá tuyến, người dùng chưa có cách tương tác và chưa có động lực. | UX / Tương tác | **Đã sửa:** thêm rái cá Mila đồng hành:<br>- Lớp phủ giới thiệu ở lần mở đầu và nút 'Hỏi Mila' theo từng màn (`TC-MAS-01`).<br>- Ăn mừng 3 mốc: lượt quét đầu, giữa chặng, hoàn tất chuyến (`TC-MAS-05`).<br>- Nhạc nền và tiếng phản hồi khi chạm, có công tắc tắt âm thanh (`BUG-018`, `814b011`).<br>- Mila giữ im lặng khi đang phát thuyết minh và không mất khi bấm Back nhanh (`BUG-009`, `4473920`, `a4a6abf`).<br>Nhóm Mascot, Chuyển động & Âm thanh: 7/7 TC PASS. |
| **FB-05** | U02 — Thầy Trần Nguyên Lân (09/12) | Trên cung đường, người dùng cần biết đang đến điểm nào và xung quanh có gì. Nên có bản đồ trong chuyến đi, định vị theo tọa độ các điểm, không chỉ dựa vào GPS. Bản đồ cần hiển thị vị trí của tất cả QR, điểm tham quan để chọn tuyến tốt hơn. | Tính năng / Bản đồ | **Đã sửa:** thêm Park Map (gói `015-park-map`, v1.6) và nâng cấp màn Chuyến đi:<br>- Màn Chuyến đi hiện tên tuyến, thanh tiến trình và nhãn 'Tiếp theo' cho điểm cần tìm (`BUG-011`, PR `#86`).<br>- Bản đồ hiện 15 điểm dừng theo tọa độ, có pin ảnh và tên VI/EN, xem được khi offline (`TC-MAP-04`).<br>- Điểm vừa quét QR được làm nổi bật trên bản đồ, giúp biết mình đang ở đâu mà không cần GPS (`TC-MAP-06`).<br>- GPS chỉ là tùy chọn, không lưu hay gửi tọa độ (`TC-MAP-07`, `TC-MAP-08`).<br>Lỗi đã sửa: `BUG-023`, `BUG-024` (`428ca59`), `BUG-025` (`c2f59dd`), `BUG-026` (`2f8a8e8`). Nhóm Park Map: 8/8 TC PASS. |
| **FB-06** | U03 — Hà (20/12) | Mila nên có thêm công dụng phù hợp với chuyến đi, ví dụ gợi ý quãng đường phù hợp, hỗ trợ khi bị lạc đường. | Tính năng / Mila | **Giải thích theo phạm vi thiết kế:**<br>- Gợi ý chọn tuyến: Mila đã gợi ý theo từng màn, kể cả màn Gợi ý tuyến, và nhắc điểm tiếp theo trong chuyến đi (`TC-MAS-01`, `TC-MAS-05`).<br>- Hỗ trợ khi lạc đường: việc này do Vườn quốc gia trực tiếp xử lý, app không đảm nhận. Tại các điểm có sóng luôn có cán bộ Vườn. Tuyến rừng sâu bắt buộc đi cùng hướng dẫn viên (`BUG-019`). Cảnh báo an toàn của mỗi tuyến có số đường dây nóng của Vườn. |
| **FB-07** | U04 — Dương (06/12) | Nội dung hơi nhiều chữ (tuy nhiên với khách tự khám phá thì đọc vẫn ổn). | Nội dung | **Đã sửa (08/12/2026):** cắt ngắn trường Cảnh báo an toàn của các tuyến xuống tối đa 6 dòng hiển thị ở cả VI và EN.<br>Nội dung trước đó đã được chuẩn hóa theo hướng ngắn gọn (30/11/2026). |

### 5.6 Chi tiết xử lý & truy vết từng góp ý (`FB-01` – `FB-07`)

#### `FB-01` — Đồng đều giao diện song ngữ VI/EN trên từng màn (`U01` — Thầy Phạm Văn Chiến, 11/11/2026)
- **Vấn đề ghi nhận:** Cùng một thành phần khi chuyển giữa tiếng Việt và tiếng Anh bị lệch số dòng (bản 1 dòng, bản 2 dòng), cần kiểm tra và chuẩn hóa từng màn hình.
- **Triển khai & bằng chứng truy vết:**
  - Màn Chi tiết tuyến / Gói offline (`SCR-M01-003`): sửa nút Download tiếng Anh bị rớt dòng ở 393 px để giữ gọn 1 hàng trên cả VI và EN (`BUG-006`, commit `6ee6095`, PR `#48`).
  - Màn Danh mục / Thẻ tuyến (`SCR-M01-001`): căn chỉnh thông số tuyến gọn 1 hàng ở màn hẹp 375 px và căn giữa chú thích ảnh (`BUG-007`, commit `7932d39`, PR `#48`).
  - Editor quản trị M03 (`SCR-M03-002/003/008`) & Nhật ký hệ thống (`SCR-M03-009`): đồng bộ hiển thị gợi ý ở cả hai cột để ô nhập VI không bị lệch thấp hơn EN, cố định độ rộng cột bảng Audit Log (`BUG-008`, commit `7518e17`, `eb34292`, PR `#45`).
  - Lớp phủ Máy quét QR (`SCR-M02-001`): bổ sung nút chuyển VI/EN trực tiếp trên màn quét camera thay vì phải đóng camera mới đổi được ngôn ngữ (`BUG-012`, commit `244dc5a`, PR `#87`).
  - Bản đồ VQG Cúc Phương (Park Map): giữ tiêu đề header và thẻ nhãn gọn 1 dòng ở cả hai ngôn ngữ (`BUG-023`, commit `eb0f78e`, `e8aa3e0`, PR `#123`).
- **Kết quả kiểm chứng:** Retest trên thiết bị thật đạt cân đối ở cả VI và EN, không cuộn ngang từ `320 px` đến `412 px`.

#### `FB-02` — Gợi ý tuyến dựa trên tất cả các trường & cho chọn nhiều tag (`U01` — Thầy Phạm Văn Chiến, 11/11/2026)
- **Vấn đề ghi nhận:** Bộ lọc gợi ý tuyến trước đây chỉ chọn đơn lẻ, chưa cho chọn nhiều tag trên tất cả các nhóm tiêu chí.
- **Triển khai & bằng chứng truy vết:**
  - Nâng cấp đặc tả [spec-M01.md](spec/spec-M01.md) & [spec-M03.md](spec/spec-M03.md) theo Change Brief [CHG-REC-2026-11-28-01](../specs/007-recommend-filters/change-brief-CHG-REC-2026-11-28-01.md) (PR `#91`, migration `#15`).
  - Cho phép chọn nhiều tag trong đủ 4 nhóm tiêu chí (logic `HOẶC` trong cùng nhóm, `VÀ` giữa các nhóm), trả về các tuyến thỏa đồng thời mọi nhóm đã chọn; bổ sung nút *"Bỏ chọn tất cả"*.
  - Khắc phục lỗi bố cục đi kèm trên màn Gợi ý tuyến (Mila không đè tiêu đề, vị trí nút *"Bỏ chọn tất cả"* gọn cùng hàng tiêu đề nhóm: `BUG-017`, commit `c4df539`, `e764402`, PR `#103`, `#107`).
- **Kết quả kiểm chứng:** `TC-M01-04` retest **PASS** ngày 08/12/2026.

#### `FB-03` — Trường Hướng dẫn viên loại trừ bắt buộc (`U01` — Thầy Phạm Văn Chiến, 11/11/2026)
- **Vấn đề ghi nhận:** Cần bổ sung trường Hướng dẫn viên; mỗi tuyến bắt buộc chọn đúng 1 trong 2 giá trị: *Bắt buộc có hướng dẫn viên* (`GUIDE_REQUIRED`) hoặc *Tự đi được* (`SELF_GUIDED`).
- **Triển khai & bằng chứng truy vết:**
  - Lập Change Brief [CHG-GUIDE-2026-11-30-02](../specs/010-guide-exclusive/change-brief-CHG-GUIDE-2026-11-30-02.md) nâng cấp [spec-M03.md](spec/spec-M03.md) v3.9 & [spec-M01.md](spec/spec-M01.md) v3.6.
  - Ép ràng buộc loại trừ lẫn nhau ở cả 3 tầng: giao diện editor M03 (`TagsStep.tsx`), bộ lọc & thẻ tuyến M01 (`BUG-019`, commit `a34bb53`, PR `#101`) và hàm kiểm tra điều kiện xuất bản trong Postgres kèm migration `#16` + pgTAP `guide_01_exclusive.test.sql` (commit `f25af12`, PR `#102`).
- **Kết quả kiểm chứng:** `TC-M03-08` retest **PASS** ngày 30/11/2026.

#### `FB-04` — Tăng tương tác và động lực cho du khách trong chuyến đi (`U01` — Thầy Phạm Văn Chiến, 11/11/2026)
- **Vấn đề ghi nhận:** Ngoài việc xem và khám phá tuyến, người dùng chưa có yếu tố tương tác và chưa có động lực xuyên suốt hành trình.
- **Triển khai & bằng chứng truy vết:**
  - Xây dựng năng lực **Mascot Mila** ([spec-Mascot.md](spec/spec-Mascot.md) v1.0 → v1.11, gói [005-visitor-mascot](../specs/005-visitor-mascot/), bộ thiết kế [docs/mascot/](mascot/README.md)) cùng **Motion & Micro-interactions** ([006-visitor-motion](../specs/006-visitor-motion/)) và **Nhạc nền / SFX Web Audio** ([011-background-music](../specs/011-background-music/change-brief-CHG-MUSIC-2026-12-07-01.md), [012-sound-and-button-motion](../specs/012-sound-and-button-motion/change-brief-CHG-AUDIO-2026-12-07-02.md)):
    - Lớp phủ giới thiệu Mila ở lần mở đầu và nút *"Hỏi Mila"* trả lời theo ngữ cảnh từng màn (`TC-MAS-01`).
    - Ăn mừng 3 mốc tiến độ thực tế: lượt quét đầu tiên, giữa chặng và hoàn tất chuyến (`TC-MAS-05`).
    - Nhạc nền rừng nhẹ nhàng & tiếng phản hồi khi chạm kèm công tắc bật/tắt ở Cài đặt (`BUG-018`, điều chỉnh âm lượng thực địa `0.85 → 0.67` ở commit `814b011`, PR `#105`).
    - Khắc phục xung đột âm thanh/điều hướng: Mila giữ im lặng khi đang phát audio/video thuyết minh và không bị biến mất khi bấm Back nhanh (`BUG-009`, commit `4473920`, `a4a6abf`).
- **Kết quả kiểm chứng:** Nhóm Mascot, Chuyển động & Âm thanh đạt **7/7 TC PASS**.

#### `FB-05` — Bản đồ hành trình, tọa độ điểm dừng & định vị vị trí QR (`U02` — Thầy Trần Nguyên Lân, 09/12/2026)
- **Vấn đề ghi nhận:** Trên cung đường, người dùng cần biết mình đang tới điểm nào và xung quanh có gì; cần bản đồ trong chuyến đi định vị theo tọa độ các điểm (không chỉ phụ thuộc GPS) và hiển thị đầy đủ điểm tham quan / vị trí các mã QR để chọn tuyến tốt hơn.
- **Triển khai & bằng chứng truy vết:**
  - Nâng cấp màn Chuyến đi (`SCR-M02-001`): bổ sung thẻ tên tuyến đang đi, thanh tiến trình chia đoạn và nhãn *"Tiếp theo"* cho điểm cần tìm (`BUG-011`, PR `#86`).
  - Xây dựng trọn gói **Park Map** ([spec-Map.md](spec/spec-Map.md) v1.0 → v1.6, Change Brief [CHG-MAP-2026-12-11-01](../specs/015-park-map/change-brief-CHG-MAP-2026-12-11-01.md), gói [015-park-map](../specs/015-park-map/), PR `#120–#126`):
    - Hiển thị **15 điểm dừng** theo tọa độ thực tế do nhóm đối chiếu `checkpointId`, có pin ảnh và tên VI/EN, xem được **100% offline** bằng `cuc-phuong.pmtiles` (`TC-MAP-04`).
    - Điểm vừa quét QR được làm nổi bật trên bản đồ (kèm mở khóa gamification), giúp du khách biết vị trí hiện tại ngay cả khi không bật GPS (`TC-MAP-06`).
    - GPS hoàn toàn là tùy chọn cục bộ trên thiết bị, không lưu và không gửi tọa độ ra máy chủ (`TC-MAP-07`, `TC-MAP-08`, khóa bằng `noDataEffect.test.ts`).
  - Đóng toàn bộ các lỗi thực địa phát sinh qua 5 vòng thử điện thoại: `BUG-023` (`eb0f78e` xóa viền trắng & gọn nhãn), `BUG-024` (`428ca59` khôi phục dấu tiếng Việt offline), `BUG-025` (`c2f59dd` chống bottom sheet che pin), `BUG-026` (`2f8a8e8` bản đồ Hybrid OpenFreeMap toàn Việt Nam khi online + popup Mila hỏi GPS lần đầu + hướng dẫn bật quyền iOS/Android).
- **Kết quả kiểm chứng:** Nhóm Park Map đạt **8/8 TC PASS**.

#### `FB-06` — Mở rộng công dụng trợ lý Mila (gợi ý quãng đường, hỗ trợ khi lạc đường) (`U03` — Hà, 20/12/2026)
- **Vấn đề ghi nhận:** Người dùng đánh giá cao bản đồ định vị mốc check-in và mong muốn Mila có thêm công dụng gắn với chuyến đi như gợi ý quãng đường phù hợp và hỗ trợ khi bị lạc đường.
- **Giải thích theo phạm vi thiết kế & kiểm chứng:**
  - *Gợi ý chọn tuyến:* Mila đã đồng hành gợi ý theo ngữ cảnh từng màn (bao gồm màn Gợi ý tuyến) và nhắc điểm dừng tiếp theo trong chuyến đi (`TC-MAS-01`, `TC-MAS-05`).
  - *Hỗ trợ khi lạc đường:* Thuộc trách nhiệm trực tiếp của Ban quản lý Vườn quốc gia, ứng dụng không đảm nhận điều hướng/cứu hộ (theo ranh giới Won't trong [MVP-Scope.md](../MVP-Scope.md) §4). Các điểm có sóng luôn có cán bộ Vườn; tuyến rừng sâu bắt buộc đi cùng hướng dẫn viên (`BUG-019`); và mỗi tuyến đều hiển thị nổi bật **số đường dây nóng của Vườn** ngay trong mục Cảnh báo an toàn.

#### `FB-07` — Độ dài văn bản hiển thị trên màn hình điện thoại (`U04` — Dương, 06/12/2026)
- **Vấn đề ghi nhận:** Giao diện dễ dùng, yêu thích Mila, nhưng cảm nhận nội dung hơi nhiều chữ (vẫn đọc ổn khi tự khám phá).
- **Triển khai & bằng chứng truy vết:**
  - Đã chuẩn hóa nội dung biên tập theo hướng ngắn gọn từ đợt 30/11/2026.
  - Ngày 08/12/2026, thiết kế lại thẻ **Cảnh báo an toàn** và cắt ngắn trường Cảnh báo an toàn của các tuyến xuống tối đa **6 dòng hiển thị** ở cả VI và EN ([CHG-UI-2026-12-08-01](../specs/013-visitor-ui-polish/change-brief-CHG-UI-2026-12-08-01.md), commit `f397ebd`, `e764402`, PR `#106`, `#107`).

### 5.7 Tổng kết tác động từ Phản hồi Người dùng thật

- **Tỷ lệ xử lý khép vòng:** **6/7 góp ý** (`FB-01`–`FB-05`, `FB-07`) đã được chuyển hóa thành Change Brief, cập nhật đặc tả, triển khai code và retest **PASS** trên thiết bị thật; **1/7 góp ý** (`FB-06`) đã được đối chiếu và giải trình minh bạch theo ranh giới thiết kế an toàn của Vườn quốc gia.
- **Điểm đánh giá định lượng thực tế:** Trung bình đạt **4,5 – 5,0 / 5** trên cả 5 tiêu chí (mức sẵn sàng sử dụng & giới thiệu bạn bè đạt **5,0 / 5**).
- **Truy vết ngược tới vòng đời sản phẩm:** Hai đợt góp ý chuyên môn của giảng viên (11/11 và 09/12) là động lực trực tiếp thúc đẩy 4 nâng cấp trọng tâm của sản phẩm: *Mascot Mila & Âm thanh* (`005`, `006`, `011`, `012`), *Bộ lọc gợi ý chọn nhiều & Nhãn hướng dẫn viên bắt buộc* (`007`, `010`), *Bản đồ VQG Cúc Phương offline/hybrid* (`015`), và *Chuẩn hóa giao diện song ngữ VI/EN* (`013`).
