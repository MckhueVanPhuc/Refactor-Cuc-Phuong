# Báo cáo Kiểm thử & Thẩm định Hệ thống (Test Report) — Cúc Phương Quest

| Thuộc tính | Giá trị |
|---|---|
| **Dự án** | Cúc Phương Quest (`Refactor-Cuc-Phuong`) |
| **Phiên bản mã kiểm chứng** | `main` @ `e239484` (cập nhật 20/12/2026) |
| **Môi trường Production** | <https://cuc-phuong-innovation.vercel.app/> (Single Vercel Project + Single Supabase Cloud Project) |
| **Bảng kịch bản AC & Nhật ký Bug (Excel)** | [test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx) *(61 kịch bản AC · 2 vòng test · 28 bug thực tế & commit sửa lỗi)* |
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

### 2.1 Cổng CI & E2E chạy trên commit mới nhất (`main @ e239484`, 20/12/2026)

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

### 3.2 Thống kê 28 Bug thực tế đã phát hiện, khắc phục & đóng (Closed)

| Mức độ (Severity) | Số lượng | Đã sửa & Retest PASS | Tồn đọng | Các lỗi điển hình đã xử lý (chi tiết xem Sheet `3_Nhat_Ky_Bug_Fix`) |
|---|---:|---:|---:|---|
| **Critical** | 1 | **1** | 0 | `BUG-003` (`405abfc`): Biến `VITE_QR_PUBLIC_BASE_URL` trên Vercel dính ký tự Tab trắng có nguy cơ làm hỏng link in trên tem QR thật. |
| **High** | 4 | **4** | 0 | `BUG-002` (`bcdf3e0`): `setState` sau unmount ở `/q/{id}` & `/trip`; `BUG-004` (`159d465`): `supabase-js` xóa `#access_token` trước khi trang khôi phục mật khẩu lazy mount; `BUG-013` (`ed330a3`): hiện 2 thông báo mâu thuẫn & 2 hình Mila khi quét QR lúc mất mạng chưa tải gói; `BUG-024` (`428ca59`): mất placeholder `{fontstack}/{range}` làm bản đồ offline không nạp được chữ tiếng Việt. |
| **Medium** | 14 | **14** | 0 | `BUG-005` (`ef4f344`): mất xuống dòng bài giới thiệu QR trên điện thoại; `BUG-008` (`7518e17`, `eb34292`): vỡ cột bảng Nhật ký hệ thống & lệch dòng trường song ngữ M03; `BUG-009` (`4473920`, `a4a6abf`): Mila nói đè khi phát 2 tệp audio & mất Mila khi bấm Back nhanh; `BUG-010` (`195acb0`): trượt ngang trang trên màn hẹp; `BUG-012` (`244dc5a`): thiếu nút VI/EN trên lớp phủ máy quét; `BUG-014` (`8258bc0`): nút "Thử lại" khi bị chặn camera; `BUG-016` (`ddeacf3`): khó đọc chữ và thiếu ảnh điểm dừng ở màn Kết thúc chuyến; `BUG-019` (`a34bb53`): loại trừ bắt buộc nhãn Hướng dẫn viên; `BUG-021` (`eeaf8ad`): lộ 19 biến `VITE_VERCEL_*` trong bundle; `BUG-025` (`c2f59dd`): pin bản đồ bị bottom sheet che khuất; `BUG-026` (`2f8a8e8`): trải nghiệm GPS ngoài Vườn & hướng dẫn mở quyền iOS/Android; `BUG-028` (`e239484`): hộp thoại xác nhận xóa gói tải trước ở màn Cài đặt bị ghi đè `position: relative`, tụt xuống dưới thẻ tuyến và đẩy UI xuống. |
| **Low (UX)** | 9 | **9** | 0 | `BUG-006` (`6ee6095`) & `BUG-007` (`7932d39`): rớt dòng thẻ tuyến ở 375 px và nút Download tiếng Anh ở 393 px; `BUG-011` (`PR #86`), `BUG-015` (`2b6b6da`), `BUG-017` (`c4df539`), `BUG-018` (`814b011`), `BUG-022` (`7757207`), `BUG-023` (`eb0f78e`), `BUG-027` (`b8137e9`). |
| **Tổng cộng** | **28** | **28** | **0** | **100% lỗi đã được sửa và khóa bằng unit/E2E test hồi quy.** |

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

> **[PHẦN ĐỂ TRỐNG ĐỂ NHÓM ĐIỀN DỮ LIỆU KHẢO SÁT & FEEDBACK CỦA GIẢNG VIÊN / NGƯỜI DÙNG THẬT]**

### 5.1 Phương pháp thu thập & Kịch bản trải nghiệm

- **Thời gian thực hiện:** `[Điền khoảng ngày, VD: .../12/2026 – .../12/2026]`
- **Hình thức:** Trải nghiệm trực tiếp trên website Production (<https://cuc-phuong-innovation.vercel.app/>) bằng điện thoại cá nhân của người tham gia (quét tem QR mẫu của tuyến *"Theo dấu người xưa"*, thử chế độ mất mạng, bản đồ Cúc Phương, rái cá Mila và/hoặc giao diện quản trị M03).
- **Các tác vụ yêu cầu người dùng thực hiện:**
  1. `[Tác vụ 1 — VD: Chọn ngôn ngữ, tìm hoặc lọc gợi ý tuyến phù hợp và xem cảnh báo an toàn]`
  2. `[Tác vụ 2 — VD: Tải gói offline, bắt đầu chuyến đi và quét mã QR trong chế độ mất sóng]`
  3. `[Tác vụ 3 — VD: Mở Bản đồ VQG Cúc Phương, xem điểm dừng đã quét và thử định vị GPS]`
  4. `[Tác vụ 4 — VD: Kết thúc chuyến đi / hoặc trải nghiệm vai trò Cán bộ Vườn trên trang quản trị M03]`

### 5.2 Đối tượng tham gia thử nghiệm

| Mã người dùng | Nhóm đối tượng / Vai trò | Thiết bị & Trình duyệt | Luồng trải nghiệm |
|---|---|---|---|
| **U01** | `[VD: Giảng viên 1 — Thầy/Cô ...]` | `[VD: iPhone ... / Safari hoặc Laptop Chrome]` | `[Du khách M01–M02 / Park Map / Quản trị M03]` |
| **U02** | `[VD: Giảng viên 2 — Thầy/Cô ...]` | `[VD: Android ... / Chrome hoặc Laptop Chrome]` | `[Du khách M01–M02 / Park Map / Quản trị M03]` |
| **U03** | `[VD: Sinh viên / Du khách mục tiêu 1]` | `[Thiết bị / Trình duyệt]` | `[Du khách theo tuyến & Offline]` |
| **U04** | `[VD: Sinh viên / Du khách mục tiêu 2]` | `[Thiết bị / Trình duyệt]` | `[Khách tự do quét QR & Bản đồ]` |
| **U05** | `[VD: Người dùng thử nghiệm 3]` | `[Thiết bị / Trình duyệt]` | `[Toàn trình M01 → M02]` |

### 5.3 Tổng hợp đánh giá định lượng (Thang điểm 1 – 5)

| Tiêu chí đánh giá | Số người trả lời (N) | Điểm trung bình (/5) | Ghi chú nhanh |
|---|---:|---:|---|
| 1. Dễ hiểu & dễ thao tác ngay lần đầu mở web ( không cần cài app ) | `[N]` | `[x.x / 5]` | `[Ghi chú]` |
| 2. Trải nghiệm tải gói & quét mã QR khi không có mạng (Offline) | `[N]` | `[x.x / 5]` | `[Ghi chú]` |
| 3. Tính hữu ích của Bản đồ Cúc Phương (Park Map) & Rái cá Mila | `[N]` | `[x.x / 5]` | `[Ghi chú]` |
| 4. Tốc độ phản hồi, thẩm mỹ giao diện & độ rõ ràng của nội dung | `[N]` | `[x.x / 5]` | `[Ghi chú]` |
| 5. Mức độ sẵn sàng sử dụng thực tế nếu đi VQG Cúc Phương | `[N]` | `[x.x / 5]` | `[Ghi chú]` |

### 5.4 Trích dẫn nhận xét thực tế (Direct Quotes)

- **Từ Giảng viên (U01):**
  > *"[Điền nguyên văn hoặc ý chính nhận xét của Thầy/Cô 1...]"*
- **Từ Giảng viên (U02):**
  > *"[Điền nguyên văn hoặc ý chính nhận xét của Thầy/Cô 2...]"*
- **Từ Người dùng thử nghiệm (U03 / U04 / U05):**
  > *"[Điền nhận xét về điểm thích nhất và điểm còn bỡ ngỡ khi dùng trên điện thoại...]"*

### 5.5 Bảng phân loại góp ý (Issues / Suggestions) & Hành động xử lý của nhóm

| # | Người góp ý | Nội dung góp ý / Vấn đề ghi nhận | Phân loại | Quyết định & Hành động xử lý của nhóm |
|---|---|---|---|---|
| **FB-01** | `[U01]` | `[Mô tả góp ý 1 từ Thầy/Cô...]` | `[UX / Tính năng / Nội dung]` | `[Đã cập nhật ở PR #... / hoặc Đưa vào kế hoạch sau MVP vì...]` |
| **FB-02** | `[U02]` | `[Mô tả góp ý 2 từ Thầy/Cô...]` | `[UX / Bản đồ / Quản trị]` | `[Đã cập nhật ở PR #... / hoặc Ghi nhận hướng mở rộng...]` |
| **FB-03** | `[U03]` | `[Mô tả góp ý 3 từ người dùng thử...]` | `[UX / Mobile]` | `[Cách nhóm đã giải quyết hoặc giải thích theo ràng buộc thiết kế]` |
| **FB-04** | `[U04]` | `[Mô tả góp ý 4...]` | `[...]` | `[...]` |
