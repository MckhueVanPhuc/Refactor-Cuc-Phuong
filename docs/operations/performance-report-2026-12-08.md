# Báo cáo Kiểm định Hiệu năng & Observability — Cúc Phương Quest

| Trường | Nội dung |
|---|---|
| Ngày chạy | 2026-12-08 |
| Phiên bản mã | `main` @ `0d36e8a` (sau PR #108, CHG-OBS-2026-12-08-01) |
| Kế hoạch | [performance-observability-plan.md](../architecture/performance-observability-plan.md) — Giai đoạn 5 và mục 5.3 Bước A |
| Môi trường | **Chỉ stack Supabase local** (Docker Desktop trên Windows 11, Intel Core Ultra 7 155H 16 nhân / 22 luồng, RAM 16 GB, Docker cấp 22 CPU / 7,5 GB). Không chạm Supabase Cloud hay Vercel (AGENTS.md §2) |
| Người chạy | Agent (Claude Code), theo yêu cầu của chủ dự án |

---

## 1. Tóm tắt

| Hạng mục | Kết quả | Mục tiêu | Đánh giá |
|---|---|---|---|
| Unit/contract/DB test (pgTAP, Deno, contract M03) | 676 + 41 + 114 passed, 0 failed | Không lỗi | ✅ Đạt |
| Benchmark M03 T199 — `lookup_qr` p95 | **13,7 ms** | ≤ 300 ms | ✅ Đạt |
| Benchmark M03 T199 — `publish` / `close` / `reopen` p95 | **1.097 / 1.201 / 1.155 ms** | ≤ 5.000 ms | ✅ Đạt |
| Load test 20 → 50 VU, 3 phút, ~80.000 request | **0% lỗi**, p95 136–286 ms toàn kỳ | Không lỗi, không tràn DB pool | ✅ Đạt (DB pool 21/100) |
| SLO độ trễ "≥ 99,5% request < 500 ms" dưới tải | 96–99,5% tùy endpoint và mức VU | ≥ 99,5% | ⚠️ Chưa đạt **trên máy local** — đuôi ~1,2 s nằm ngoài code ứng dụng (§4.3), cần đo lại trên cloud |
| Health checks `/livez`, `/readyz` | 200 khi khỏe; **503** khi DB dừng (timeout 2 s); `/livez` vẫn 200 | Trung thực, không `200` kèm lỗi | ✅ Đạt |
| Correlation ID + JSON log | 33.986/33.986 dòng log có `request_id` + `trace_id` + `duration_ms` | 100% | ✅ Đạt |
| **Lighthouse chính thức (PageSpeed Insights, Production, 2026-12-11)** | Hiệu suất **Mobile 94–97, Desktop 100**; Hỗ trợ tiếp cận 100; Phương pháp hay nhất 100; SEO 83 → **100** sau PR #117; cả 3 trang đạt 100/100/100 ở ba nhóm còn lại (§11.2) | ≥ 90 | ✅ Đạt (§11) |
| PWA — LCP (Mobile, Fast 3G, CPU 4×, tải lần đầu) | **6,0–9,3 s** | < 2,5 s | ❌ Chưa đạt |
| PWA — CLS | **0,077–0,275** | 0 (design-system §4.3.2) | ❌ Chưa đạt — nguyên nhân chính: bong bóng Mila chèn vào luồng (§5.3) |
| PWA — TBT (thay INP trong phòng lab) | 0–236 ms | INP < 200 ms | ✅ Chấp nhận được (INP cần đo trên người dùng thật) |
| Offline: tải gói + mở lại khi mất mạng | Tải gói 3,2 s (Fast 3G); mở lại offline OK, CLS 0 | Không lỗi, CLS 0 | ✅ Đạt |
| E2E `*-local-stack` | **2 test lỗi** do hiệu ứng nút lơ lửng (CI `local-stack` của `main` đỏ từ PR #105) | Xanh | ✅ Đã sửa (PR #109); CI `main` xanh cả `local-stack` sau merge |
| Kiểm định cloud (Giai đoạn 5.2, chạy 2026-12-09) | Health, correlation, log JSON trên cloud ✅; server p95 48–120 ms ✅; Sentry web nhận lỗi thử ✅ (sau khi sửa DSN); ảnh nội dung nguyên cỡ làm Danh mục tải 4,5 MB ❌ | — | ⚠️ Xem **§8** |

**Kết luận ngắn:** phía backend (Postgres, PostgREST, Edge Functions) **khỏe và còn rất nhiều dư địa** ở quy mô dữ liệu lớn: 0 lỗi, độ trễ trung vị vài chục ms, DB pool dùng 21%. Điểm yếu thật nằm ở **frontend lần tải đầu**: ảnh nặng (logo PNG 226 KB hiển thị cao 40 px, ảnh nền 259–286 KB) và **dịch bố cục do bong bóng Mila**. Cả hai đều sửa được bằng thay đổi nhỏ.

---

## 2. Công cụ và cách đo

Máy không có k6, Autocannon và Lighthouse. Để **không cài thêm phụ thuộc** khi chưa được duyệt (AGENTS.md §6), các bước tương ứng được thay như sau:

| Kế hoạch ghi | Đã dùng | Ghi chú |
|---|---|---|
| k6 / Autocannon | Script Node (`fetch` có sẵn), cùng kịch bản 20 → 35 → 50 VU, mỗi bậc 60 s | Trộn tải: `published_routes` 30%, `active_journey_snapshots` 20%, `lookup_qr` 30%, `session-intake` 10%, `health/readyz` 10% |
| Lighthouse / DevTools | Playwright + Chrome DevTools Protocol: Pixel 7 (412×915), **CPU chậm 4×**, mạng **Fast 3G** (562 ms RTT, ~1,44 Mbps) và **Slow 3G** (2 s RTT, ~400 kbps) | Đo FCP, LCP (kèm phần tử LCP), CLS (kèm nguồn dịch), TBT, byte tải. **Không có điểm Lighthouse 0–100** |
| `docker stats` + `pg_stat_activity` | Lấy mẫu mỗi 5 s trong load test | USE: CPU, RAM, kết nối Postgres |

Bản build để đo PWA: `vite build` (production, `VITE_FEATURE_MASCOT=on`), phục vụ bằng `vite preview` (có gzip), trỏ vào stack local.

Dữ liệu:
- **API/DB:** `test_support.perf_world()` — 10 tuyến × 30 điểm dừng × 20 điểm tham quan (cùng bộ dữ liệu với T199). Mỗi snapshot hành trình ~**309 KB**.
- **PWA:** 2 tuyến được xuất bản qua đúng luồng M03 bằng E2E `m01-local-stack` (V4, V10), có ảnh thật trong Storage. Bộ `perf_world` không dùng được cho PWA vì không khớp contract M01 (app báo "Hiện chưa có tuyến nào để chọn").

Dữ liệu thử đã được dọn bằng `test_support.reset_m03()` sau khi đo.

---

## 3. Kiểm thử chức năng nền (mục 5.3, Bước A)

| Lệnh | Kết quả |
|---|---|
| `supabase db reset` | OK |
| `supabase test db` (pgTAP) | **15 file, 676 test — PASS** |
| `deno test supabase/functions` | **41 passed, 0 failed** (gồm `health`) |
| `M03_LOCAL_STACK=1 npx vitest run …supabaseAdminApi.contract.local.test.ts` | **114 passed, 19 skipped** |
| `PW_LOCAL_STACK=1 npx playwright test --project=m03-local-stack` | **68 passed, 15 skipped** |
| `--project=m01-local-stack` | 3 passed, **1 failed** (V17), 1 không chạy → **5/5 passed** sau bản sửa §6 |
| `--project=m02-local-stack` | 1 passed, **1 failed** (V5), 7 không chạy → **9/9 passed** sau bản sửa §6 |

---

## 4. Backend

### 4.1 Benchmark M03 — T199 (`test-results/m03-perf.json`)

Bộ dữ liệu 10 tuyến × 30 điểm dừng × 20 điểm tham quan, 10 lần mỗi thao tác, 100 lần `lookup_qr`:

| Thao tác | p95 | Mục tiêu | Kết quả |
|---|---|---|---|
| `lookup_qr` (du khách quét mã) | **13,7 ms** | ≤ 300 ms | ✅ (nhanh hơn mục tiêu ~22 lần) |
| `open_publication_review` | 758 ms | — | — |
| `publish_unit` (dựng lại 10 hành trình) | **1.097 ms** | ≤ 5.000 ms | ✅ |
| `close_checkpoint` | **1.201 ms** | ≤ 5.000 ms | ✅ |
| `reopen_checkpoint` | **1.155 ms** | ≤ 5.000 ms | ✅ |

Sau benchmark có 310 snapshot hành trình.

### 4.2 Load test 20 → 35 → 50 VU (3 phút)

Chạy với Edge Runtime ở chế độ `per_worker` (xem §4.4). Tổng hợp cả kỳ:

| Endpoint | Request | Req/s | Lỗi | p50 | p95 | p99 | Max |
|---|---|---|---|---|---|---|---|
| `GET published_routes` (10 tuyến) | 24.301 | 135,0 | **0%** | 40 ms | 175 ms | 1.412 ms | 2.242 ms |
| `GET active_journey_snapshots` (309 KB) | 15.936 | 88,5 | **0%** | 30 ms | 159 ms | 1.396 ms | 2.229 ms |
| `POST rpc/lookup_qr` | 23.914 | 132,8 | **0%** | 26 ms | 152 ms | 1.378 ms | 2.224 ms |
| `POST functions/v1/session-intake` | 8.049 | 44,7 | **0%** | 62 ms | 241 ms | 1.530 ms | 4.354 ms |
| `GET functions/v1/health/readyz` | 7.944 | 44,1 | **0%** | 64 ms | 286 ms | 1.489 ms | 2.255 ms |

Theo từng bậc tải:

| VU | Throughput | `published_routes` p95 / <500 ms | `lookup_qr` p95 / <300 ms | `session-intake` p95 / <500 ms |
|---|---|---|---|---|
| 20 | **490 req/s** | 47 ms / 99,33% | 29 ms / 99,44% | 110 ms / 98,44% |
| 35 | **487 req/s** | 92 ms / 98,75% | 70 ms / 99,13% | 173 ms / 95,98% |
| 50 | **357 req/s** | 296 ms / 97,01% | 264 ms / 96,15% | 351 ms / 96,09% |

**USE (Postgres):** kết nối tối đa **21/100** (pool PostgREST), không có kết nối chờ; RAM ~250 MB. Không tràn pool.

Ảnh chụp `docker stats` ở 50 VU:

| Container | CPU | RAM |
|---|---|---|
| PostgREST | 371% | 154 MB |
| Postgres | 325% | 249 MB |
| Edge Runtime | 117% | **2,0 GB** |
| Kong | 51% | 194 MB |

Toàn bộ stack cùng chương trình tạo tải chạy chung một laptop, nên ở 50 VU **CPU của máy bão hòa**. Throughput giảm từ 490 xuống 357 req/s là do giới hạn của máy đo, không phải của ứng dụng.

### 4.3 Vì sao p99 cao (~1,4 s) mà p95 thấp?

- Phân bố độ trễ có **hai cụm**: tỷ lệ request dưới 300 ms gần bằng tỷ lệ dưới 500 ms. Request hoặc nhanh (vài chục ms), hoặc bị treo **~1,2–1,5 s**. Hiện tượng có ở mọi endpoint, kể cả GET thuần qua PostgREST, và đã xuất hiện từ 20 VU khi CPU còn thấp.
- `duration_ms` do chính Edge Function ghi trong log JSON (33.986 dòng): `health` p99 **238 ms** (max 470 ms), `session-intake` p99 **248 ms** (max 609 ms, chỉ 5 request > 500 ms). Phía client cùng lúc thấy p99 1,4–1,5 s.
- ⇒ Khoảng ~1,2 s thêm vào **nằm ngoài code ứng dụng**, ở chặng Kong / chuyển tiếp cổng của Docker Desktop trên Windows (giống thời gian chờ thử lại kết nối TCP). Đây là **giả thuyết có bằng chứng**, chưa chứng minh trọn vẹn.
- **Hệ quả cho SLO:** trên máy local, SLO "≥ 99,5% request < 500 ms" chưa đạt (96–99,5%). Không thể kết luận cho Production. **Cần đo lại đuôi độ trễ trên Supabase Cloud** (§7), nơi không có tầng Docker Desktop.

### 4.4 Edge Runtime local dùng chính sách `oneshot`

`supabase/config.toml` không khai báo `[edge_runtime]`, nên CLI dùng mặc định `policy = "oneshot"`: mỗi request tạo một worker mới, tiện cho hot reload. Lần chạy đầu ở chế độ này, Edge Runtime **117% CPU, 2,1 GB RAM**, throughput 438 → 378 req/s.

Khi tạm đổi sang `per_worker` (đúng khuyến nghị cho load test trong mẫu config của Supabase), throughput ở 20–35 VU tăng lên **576 / 555 req/s**. Thay đổi `config.toml` này **đã được hoàn nguyên**, không commit.

**Đề xuất:** ghi vào kế hoạch §5.1 rằng load test local phải đặt `[edge_runtime] policy = "per_worker"`.

---

## 5. Frontend PWA

Thiết bị giả lập Pixel 7, CPU chậm 4×. "Lần đầu" = không cache, không service worker. "Lần sau" = service worker và cache đã có.

### 5.1 Lần đầu vào app (màn chọn ngôn ngữ)

| Mạng | FCP | LCP | Phần tử LCP | CLS | TBT | Byte tải (JS / ảnh) |
|---|---|---|---|---|---|---|
| Fast 3G | 3,6 s | **7,6 s** | ảnh `logo-emblem.png` | 0,043 | 0 ms | 805 KB (280 / 513) |
| Slow 3G | 11,5 s | **26,4 s** | ảnh `logo-emblem.png` | 0,043 | 0 ms | 805 KB |

Hai tài nguyên lớn nhất: `background_mobile.jpg` **286 KB** và `logo-emblem.png` **226 KB**. Logo là PNG **480 × 412 px**, nhưng chỉ hiển thị cao **40 px** (`.logo` = `--space-8 + --space-2`).

### 5.2 Từng màn, đã chọn ngôn ngữ, không cache (kiểu Lighthouse)

| Mạng | Màn | FCP | LCP | Phần tử LCP | CLS | TBT | KB (JS / ảnh) |
|---|---|---|---|---|---|---|---|
| Fast 3G | Danh mục | 3,4 s | **9,3 s** | chữ bong bóng Mila | **0,275** | 106 ms | 627 (292 / 313) |
| Fast 3G | Chi tiết tuyến | 3,7 s | **6,0 s** | tiêu đề `h1` | **0,149** | 236 ms | 843 (296 / 525) |
| Fast 3G | Gợi ý tuyến | 3,5 s | **6,1 s** | tiêu đề `h1` | 0,077 | 52 ms | 846 (288 / 541) |
| Slow 3G | Danh mục | 11,1 s | 25,7 s | chữ bong bóng Mila | 0,275 | 33 ms | 627 |
| Slow 3G | Chi tiết tuyến | 11,4 s | 19,9 s | tiêu đề `h1` | 0,149 | 118 ms | 843 |
| Slow 3G | Gợi ý tuyến | 11,2 s | 19,3 s | tiêu đề `h1` | 0,077 | 4 ms | 846 |

Lần sau (service worker, Fast 3G):

| Màn | FCP | LCP | CLS | KB tải qua mạng |
|---|---|---|---|---|
| Danh mục | 0,44 s | 4,2 s (chữ bong bóng Mila) | 0,274 | 8 |
| Chi tiết tuyến | 0,51 s | **0,70 s** | 0,149 | 17 |
| Gợi ý tuyến | 0,60 s | **1,24 s** | 0,076 | 263 (ảnh nền chưa precache) |

Dung lượng JS:
- JS + CSS khởi động (tham chiếu trực tiếp trong `index.html`): **648 KB thô, 201 KB gzip, 177 KB brotli**.
- Toàn bộ chunk JS: 1.644 KB thô, 506 KB gzip.
- Precache service worker: 126 file, 3,0 MB.

Không có lỗi console ở bất kỳ màn nào khi online.

### 5.3 Nguồn gây CLS

| Màn | Thời điểm | Dịch chuyển | Nguyên nhân |
|---|---|---|---|
| Danh mục | ~1,2 s | Ô tìm kiếm và danh sách tuyến bị đẩy xuống ~105 px | Bong bóng lời thoại của Mila chèn vào đầu màn, không giữ chỗ trước |
| Chi tiết tuyến | ~1,0 s | Ô Cảnh báo an toàn, khu nút "Bắt đầu" bị đẩy xuống ~153 px | Bong bóng Mila "Trước khi đi, bạn đọc kỹ phần Cảnh báo an toàn…" chèn vào |
| Gợi ý tuyến | ~0,8 s | Cả form bị đẩy xuống ~105 px | Bong bóng Mila dưới tiêu đề |

Ở Danh mục, **phần tử LCP là chữ trong bong bóng Mila** (`._text_1hvfl`, thuộc CSS `mascot`). Chữ hiện dần 30 ký tự/giây, nên LCP bị đẩy muộn theo, kể cả khi đã có cache (4,2 s).

Trên mạng chậm, CLS Danh mục cộng dồn tới 0,275 vì còn thêm các lần dịch khác khi danh sách và ô tìm kiếm hiện sau khi dữ liệu về.

### 5.4 Offline

| Kiểm tra | Kết quả |
|---|---|
| Tải gói offline tuyến "Bản Mường" (Fast 3G) | ✅ Xong trong **3,2 s**, 15 KB (gói thử nhỏ; gói thật nhiều ảnh sẽ lâu hơn theo dung lượng) |
| Mất mạng → mở lại Chi tiết tuyến và Danh mục | ✅ App shell mở từ service worker, không trắng trang, hiện thông báo "Chưa tải được danh sách tuyến. Hãy kiểm tra kết nối và thử lại.", **CLS 0**. Chưa kiểm riêng phần dữ liệu đã lưu hiển thị kèm |
| Lỗi console khi offline | 2 dòng `net::ERR_INTERNET_DISCONNECTED`: do trình duyệt tự ghi khi request mạng thất bại, không phải lỗi JavaScript; không có `pageerror` |

---

## 6. Observability: xác nhận khi chạy thật

| Tiêu chí | Kiểm tra | Kết quả |
|---|---|---|
| #1 JSON Logs | Log `supabase functions serve` trong load test và `deno test` | ✅ 33.986/33.986 dòng là JSON một dòng, `timestamp` UTC `Z`, đủ `level`, `service`, `env`, `version`, `message`, `route`, `status`, `duration_ms` |
| #2 Log Security | Đọc mẫu log lỗi `translate` (400/502) | ✅ Chỉ có `reason`, `error.type`, `error.message`; không có body, token, key |
| #3 Correlation | Gửi `X-Request-Id: perf-check-…` và `traceparent` tới `/health/readyz` | ✅ Header trả về giữ nguyên `x-request-id`, `traceparent` mang cùng trace-id; dòng log có đúng `request_id` và `trace_id` đó |
| #6 Health Checks | Gọi khi khỏe; tạm dừng container Postgres (`docker pause`) rồi gọi lại | ✅ Khỏe: `/livez` và `/readyz` → `200 {"status":"pass"}`. DB dừng: `/readyz` → **`503 {"status":"fail","checks":{"database":"timeout"}}`** sau 2,06 s, `/livez` vẫn `200`. DB chạy lại → `/readyz` về `200` |
| #4, #5, #8, #9 | Metrics OTLP, Grafana, Alert, Sentry | ⏸ Cần endpoint/DSN trên cloud — chưa kiểm được ở local |

### Lỗi phát hiện thêm: CI `local-stack` của `main` đỏ từ PR #105

- **Triệu chứng:** V17 (m01) và V5 (m02) hết giờ ở `locator.click` nút "Bắt đầu" (`waiting for element to be visible, enabled and stable`). Lịch sử CI: job `local-stack` **thất bại ở mọi lần push lên `main` từ PR #105 tới PR #108**. Job này chỉ chạy khi push lên `main`, nên PR không phát hiện được.
- **Nguyên nhân:** hiệu ứng lơ lửng của nút (CHG-AUDIO-2026-12-07-02) khiến nút không bao giờ "đứng yên". Bản sửa trước chỉ tắt hiệu ứng cho build `MODE e2e/fake`, trong khi các project `*-local-stack` chạy `npm run dev`.
- **Bản sửa:** nhánh `fix/e2e-still-buttons-local-stack`, commit `2d06672`, cùng PR với báo cáo này. Điều kiện mới: `!__IS_PRODUCTION_BUILD__ && navigator.webdriver`. Production và người xem bằng mắt không bị ảnh hưởng.
- **Đã kiểm:** `m01-local-stack` 5/5, `m02-local-stack` 9/9, `tsc` PASS, unit test `src/app` 73/73.

---

## 7. Chưa chạy được và việc cần làm tiếp

### 7.1 Kiểm định cloud (Giai đoạn 5.2) — chưa chạy

Theo AGENTS.md §2, deploy Edge Function, đặt secret và cấu hình Vercel/Supabase Cloud chỉ do người vận hành cloud hoặc chủ dự án thực hiện. Repo cũng không ghi địa chỉ Production cụ thể.

| Việc | Ai làm |
|---|---|
| Deploy Edge Function `health` và các function đã cập nhật lên Supabase Cloud | Người vận hành cloud |
| Đặt `SENTRY_DSN`, `APP_ENV=production`, `OTEL_EXPORTER_OTLP_ENDPOINT`; `VITE_SENTRY_DSN` trên Vercel | Người vận hành cloud / chủ dự án |
| PageSpeed Insights / Lighthouse trên URL Vercel thật: `/`, `/routes/:id`, `/recommend` | Agent chạy được (chỉ đọc) nếu có URL và được đồng ý |
| 20–30 request đọc tuần tự tới `published_routes` và `/health/readyz` từ mạng Việt Nam, so p99 với §4.3 | Agent chạy được (chỉ đọc) sau khi `health` được deploy |
| Tra `request_id` trong Supabase Edge Logs; thử lỗi an toàn với Sentry; import dashboard và alert | Người vận hành cloud |

### 7.2 Đề xuất cải thiện (theo ưu tiên)

| # | Việc | Lý do / tác động dự kiến | Công sức |
|---|---|---|---|
| 1 | Merge bản sửa CI `local-stack` (§6), cùng PR với báo cáo này | `main` đang đỏ; mất lưới an toàn tích hợp thật | Rất nhỏ (đã có commit) |
| 2 | **Giữ chỗ cho bong bóng Mila** (đặt chiều cao cố định cho slot, hoặc đặt bong bóng nổi bằng `position: absolute`) | CLS 0,077–0,275 → ~0. Đáp ứng design-system §4.3.2 ("CLS 0") và SLO; LCP Danh mục không còn phụ thuộc chữ hiện dần | Nhỏ–vừa; cần sửa design-system §9 và spec-Mascot nếu đổi vị trí |
| 3 | **Thu nhỏ logo**: 480×412 PNG 226 KB → bản 2× (~96 px cao) WebP/PNG tối ưu (ước tính ~10–20 KB) | Phần tử LCP của lần đầu vào app; dự kiến cắt ~200 KB, LCP Fast 3G giảm vài giây | Nhỏ (agent được phép nén/đổi cỡ asset có sẵn — cần chủ dự án xác nhận vì logo không thuộc `assets/mascot/`) |
| 4 | Nén ảnh nền `background_mobile.jpg` (286 KB), `background_recommend.jpg` (259 KB) sang WebP/AVIF, cỡ theo màn điện thoại | ~-400 KB ở lần đầu; ảnh nền Gợi ý tuyến hiện tải lại ở lần sau (263 KB) vì chưa vào precache | Nhỏ |
| 5 | Ghi vào kế hoạch: load test local phải dùng `[edge_runtime] policy = "per_worker"` | Số đo Edge ở chế độ `oneshot` xấu hơn thực tế | Rất nhỏ |
| 6 | Cân nhắc cài k6 và Lighthouse CI (hoặc chạy `npx lighthouse`) | Có điểm Lighthouse chuẩn và kịch bản tải chuẩn để so giữa các lần đo | Cần chủ dự án duyệt cài công cụ |
| 7 | Chạy lại toàn bộ load test trên máy hoặc runner tách biệt khỏi stack (hoặc trên cloud) | Loại bỏ hiện tượng tranh CPU và đuôi ~1,2 s của Docker Desktop | Vừa |

### 7.3 Cập nhật checklist của kế hoạch

Mục **"Performance Targets"** ở §4 của kế hoạch nay có số liệu:
- **T199 đạt.**
- **Load test local không tràn DB pool.**
- **Mobile Lighthouse chưa đạt:** LCP và CLS cần xử lý các mục 2–4 ở trên, rồi đo lại, kể cả trên URL Production.

Tài liệu kế hoạch chưa được sửa trong lần chạy này.

---

## 8. Kiểm định trên cloud (2026-12-09)

Sau khi PR #109, #110 merge và Production chạy đúng commit `1848fc1`:
- Người vận hành cloud đã deploy 4 Edge Function (`health`, `session-intake`, `admin-accounts`, `translate`) và đặt `APP_ENV`, `LOG_LEVEL`, `SENTRY_DSN` (Bước 4 của hướng dẫn). Agent không chạy bước này (AGENTS.md §2).
- Agent chỉ chạy các phép đo **chỉ đọc**, từ một máy ở Việt Nam (request qua Cloudflare HAN tới Supabase `ap-southeast-1`).

Không ghi Project Ref, khóa hay URL có token vào báo cáo.

### 8.1 Observability trên cloud

| Tiêu chí | Kiểm tra | Kết quả |
|---|---|---|
| #6 Health Checks | `GET /functions/v1/health/livez`, `/readyz` | ✅ `200 {"status":"pass"}`; 60/60 request `200` |
| #3 Correlation | Gửi `X-Request-Id: verify-2026-12-09-01` | ✅ Phản hồi trả lại đúng `x-request-id` và có `traceparent` (do gateway Supabase sinh) |
| #1 JSON Logs | Supabase Dashboard → Edge Functions → health → Logs | ✅ Dòng log JSON có `"env":"production"`, `request_id`, `trace_id`, `duration_ms` |
| Cache header Vercel | `curl -I` | ✅ `/assets/*`: `public, max-age=31536000, immutable`, nén **Brotli**; HTML: `no-cache` |
| #9 Error Tracker (web) | Lỗi thử `setTimeout(() => { throw new Error('sentry-verify-2026-12-09') })` trên trang Production | ✅ Sau khi sửa DSN (lúc đầu `VITE_SENTRY_DSN` là chuỗi `DSN 1`): Sentry nhận issue, `environment: production`, release `0.1.0`, có stack trace và Trace ID, URL không có query/token, **Users: 0** (không định danh người dùng). Console trang chủ không còn lỗi. Stack trace trỏ vào file đã nén vì chưa có source map (P7) |
| #9 Error Tracker (Edge) | — | ⏸ Đã đặt `SENTRY_DSN`; chưa có cách gây lỗi thử an toàn |

### 8.2 Độ trễ API (30 request tuần tự, mỗi request mở kết nối TLS mới)

"Server" là thời gian gateway chờ dịch vụ phía sau (`x-envoy-upstream-service-time`).

| Endpoint | Server p50 / p95 / max | Chờ phản hồi p50 / p95 | Tổng p50 / p95 / max |
|---|---|---|---|
| `GET rest/v1/published_routes` (11 tuyến, 25 KB) | **44 / 48 / 48 ms** | 242 / 371 ms | 380 / 510 / 596 ms |
| `GET functions/v1/health/readyz` (Edge + truy vấn DB) | **42 / 120 / 159 ms** | 175 / 895 ms | 303 / 1.127 / 1.601 ms |
| `GET functions/v1/health/livez` | — | — | 263 / 769 / 903 ms |

Nhận xét:
- **Phía server rất tốt**, xa mục tiêu SLO 500 ms. Điều này khớp với kết luận §4.3: đuôi ~1,2 s đo ở máy local là do tầng mạng của Docker Desktop.
- Phần còn lại là **mạng Việt Nam ↔ Singapore** cộng bắt tay TLS (128–382 ms). Trình duyệt thật dùng lại kết nối HTTP/2 và HTTP/3, nên chi phí bắt tay chỉ phải trả một lần.
- Request đầu tiên tới `readyz` mất 2,7 s vì function đang khởi động lạnh.

### 8.3 PWA trên Production

PageSpeed Insights API trả `429` (hết hạn mức chung khi gọi không có API key), nên các số dưới đây đo bằng cùng script Playwright ở §5, trên URL Production thật. **Chưa có điểm Lighthouse 0–100**; chủ dự án có thể chạy tại pagespeed.web.dev.

| Mạng | Màn | FCP | LCP | CLS | TBT | Byte tải (ảnh) |
|---|---|---|---|---|---|---|
| Fast 3G | Lần đầu (chọn ngôn ngữ) | 6,5 s | 7,5 s | **0** | 0 ms | 502 KB (161) |
| Slow 3G | Lần đầu (chọn ngôn ngữ) | 9,7 s | 14,6 s | **0** | 0 ms | 502 KB |
| Fast 3G | Danh mục | 3,4 s | 4,9 s | 0,183 | 658 ms | 447 KB (63) |
| Fast 3G | Chi tiết tuyến | 3,1 s | 4,7 s | 0,141 | 842 ms | 525 KB (153) |
| Fast 3G | Gợi ý tuyến | 3,3 s | 5,0 s | 0,076 | 60 ms | 610 KB (233) |
| Slow 3G | **Danh mục** | 9,5 s | **45,8 s** | **0,498** | 508 ms | **4.505 KB (4.119)** |

Lần sau (service worker, Fast 3G): Danh mục LCP 6,1 s; Chi tiết tuyến **2,1 s**; Gợi ý tuyến **1,9 s**.

| Kiểm tra | Kết quả |
|---|---|
| Tải gói offline tuyến "Chinh phục Đỉnh Mây Bạc" (Fast 3G) | ✅ Xong, nhưng **27,3 s, 4,6 MB** |
| Mất mạng → mở lại | ✅ App shell mở, CLS 0 |

### 8.4 Phát hiện mới trên Production

| # | Phát hiện | Tác động | Đề xuất |
|---|---|---|---|
| P1 | **Ảnh nội dung dùng nguyên cỡ gốc.** Ảnh đại diện thẻ tuyến tới **1,88 MB** (thêm 874, 416, 313 KB…), trong khi chỉ hiển thị nhỏ trên thẻ. M03 cho tải ảnh tới 2 MB và không đổi cỡ (`IMAGE_MAX_MB = 2`) | Danh mục Slow 3G tải 4,5 MB, LCP 45,8 s. Gói offline 4,6 MB. Tốn dữ liệu di động của du khách | **Nén và đổi cỡ ảnh ngay khi quản trị viên tải lên ở M03** (ví dụ WebP, cạnh dài ≤ 1600 px, kèm bản nhỏ cho thẻ tuyến), rồi xử lý lại ảnh đã có. Là thay đổi hành vi M03 (FR-M03-004) → cần change brief. Image Transformations của Supabase cần gói trả phí |
| P2 | ~~`VITE_SENTRY_DSN` trên Vercel là `DSN 1`~~ | — | ✅ **Đã sửa 2026-12-09**, đã xác nhận bằng lỗi thử |
| P3 | **Bundle công khai chứa giá trị `VITE_VERCEL_*`** (kiểm lại sau khi redeploy: vẫn còn 19 biến): tài khoản và tên người commit, commit message, chủ repo, Vercel project ID, cấu hình observability | Lộ thông tin nội bộ (không phải secret) | (a) Tắt "Automatically expose System Environment Variables" trong Vercel; (b) `src/shared/config/env.ts` chỉ đọc từng biến cần dùng thay vì truyền nguyên `import.meta.env`, để Vite không đóng gói các biến còn lại |
| P4 | TBT trên Production cao hơn local (658–842 ms ở Danh mục, Chi tiết tuyến) | Trang phản hồi chạm chậm hơn trên máy yếu | Theo dõi sau khi sửa P2; xem lại thời điểm nạp `errorTracker` (33 KB) và script analytics |
| P5 | Cảnh báo khi deploy `session-intake`: *"Specifying import_map through flags is no longer supported"* | Không ảnh hưởng hiện tại; có thể lỗi ở CLI sau này | Bỏ `import_map` trong `[functions.session-intake]` của `supabase/config.toml`, dùng `deno.json` |
| P7 | Stack trace trên Sentry trỏ vào JS đã nén (`errorTracker-*.js:2:73854`) | Khó đọc vị trí lỗi trong mã nguồn | Tải source map lên Sentry lúc build Production (không phục vụ source map công khai) |
| P6 | Dashboard Grafana truy vấn `http_requests_total`, nhưng Edge chỉ đẩy trace OTLP (`/v1/traces`), không có endpoint `/metrics` | Các ô RED của Edge trên dashboard sẽ trống | Thêm đẩy metric qua OTLP (`/v1/metrics`), hoặc đổi dashboard sang span-metrics |

Khoảng 15 lượt tải trang của bot đo lường (2026-12-09) có thể xuất hiện trong Vercel Speed Insights hôm đó.

## 9. Cập nhật 2026-12-10: P3–P7 đã sửa và xác nhận trên Production

Sửa ở PR #112 (P3–P7) và #113 (bỏ lỗi `Failed to create deploy: 404` của plugin Sentry trong log build Vercel); P1 tạm gác theo chủ dự án (tốc độ ảnh thẻ đã ổn hơn).

**Deploy Edge Function lần này do agent chạy** theo chỉ định của chủ dự án trong chat 2026-12-10 (AGENTS.md §2: người vận hành cloud do chủ dự án chỉ định). Chỉ chạy `supabase functions deploy` cho `health`, `session-intake`, `admin-accounts`, `translate`; không đụng database, migration hay secret. Mọi kiểm tra sau deploy đều không ghi dữ liệu.

| # | Sửa | Xác nhận trên Production |
|---|---|---|
| P3 | `env.ts` chỉ đọc 6 biến cần dùng | ✅ Bundle chứa **0** biến `VITE_VERCEL_*` (trước: 19), không còn tên người commit hay SHA |
| P4 | Nạp Sentry và analytics khi trình duyệt rảnh (≤ 3 s) | ✅ Đo trước khi sửa: TBT trung vị 397 → 283 ms khi bỏ hai nhóm script khỏi lúc dựng trang. Sentry vẫn nhận lỗi sau khi nạp |
| P5 | Bỏ `import_map`; `functions/session-intake/deno.json` | ✅ Deploy không còn cảnh báo; payload sai → `422 {"result":"INVALID"}` (zod nạp đúng) |
| P6 | Edge đẩy metric OTLP `/v1/metrics`; telemetry chạy qua `EdgeRuntime.waitUntil` | ✅ Kiểm bằng bộ nhận OTLP giả ở local (5 request → 5 trace + 5 lần gửi metric). Trên cloud chưa đặt `OTEL_EXPORTER_OTLP_ENDPOINT` nên chưa gửi |
| P7 | Source map tải lên Sentry khi build Production (debug ID), xóa `.map` trước deploy | ✅ Sentry có artifact bundle (196 file mỗi bản); `.map` trên Production trả **404**; lỗi thử có stack trace ghép về file gốc (`…/@sentry/browser/build/npm/esm/prod/helpers.js:70:14 in sentryWrapped`) |

Sau deploy (2026-12-10): `/health/readyz` `200` có `x-request-id`; `/health/livez` `200`; `admin-accounts`, `translate` không token → `401`.

### 9.1 Bảng chấm 10 tiêu chí (cập nhật)

| # | Tiêu chí | Trạng thái |
|---|---|---|
| 1 | JSON Logs | ✅ |
| 2 | Log Security | ✅ |
| 3 | Correlation ID | ✅ |
| 4 | RED/USE Metrics | ⚠️ Code đã đẩy metric; chờ đặt `OTEL_EXPORTER_OTLP_ENDPOINT` và nối Supabase Metrics API |
| 5 | Golden Signals Dashboard | ⏸ Chờ import lên Grafana |
| 6 | Health Checks | ✅ |
| 7 | SLI/SLO | ✅ |
| 8 | Symptom Alerts | ⏸ Chờ import lên Grafana |
| 9 | Error Tracker | ✅ Web (có source map); Edge đã đặt DSN và gửi qua `waitUntil`, chưa có lỗi thật để quan sát |
| 10 | Log Retention | ✅ |

**7/10 đạt**; #4, #5, #8 chỉ còn phần cấu hình Grafana Cloud (người vận hành cloud), không còn việc code.

## 10. Cập nhật 2026-12-11: Grafana Cloud hoàn tất

Chủ dự án chỉ định agent cấu hình phần Grafana (chat 2026-12-11). Agent dùng API Grafana bằng service account tạm `claude-setup` (hết hạn sau 1 ngày, xóa sau khi xong) và đặt lại secret `OTEL_EXPORTER_OTLP_HEADERS` trên Supabase. Chủ dự án tự tạo Synthetic check và scrape job Metrics Endpoint (có Supabase secret key). Không ghi token hay key vào repo.

| Hạng mục | Kết quả |
|---|---|
| Metric Edge qua OTLP (`http_requests_total`, `http_request_duration_seconds`) | ✅ Có trên Prometheus của Grafana Cloud. Lần đầu "No data" vì secret header không chứa đúng token (so mã băm trong `secrets list`); đã đặt lại |
| Trace Edge trên Tempo | ✅ Có; sau PR #115 span là span gốc (cột Service/Name hiện `health`, `GET /health/readyz`) |
| Metric Postgres/PostgREST (Supabase Metrics API, scrape mỗi 1 phút) | ✅ 333 metric (`node_*`, `pgbouncer_*`, `pgrst_db_pool_*`…) |
| Dashboard "Cúc Phương Quest — Golden Signals" | ✅ Import qua API; 12/12 ô có số liệu khi có lưu lượng. Ô USE sửa theo metric thật: CPU (tỉ lệ idle `node_cpu_seconds_total`), RAM (`MemAvailable/MemTotal`), pool PostgREST (max / available / waiting) |
| Synthetic check `cuc-phuong-readyz` (Singapore, Tokyo, 1 phút) | ✅ `probe_success = 1` |
| 3 alert Grafana-managed | ✅ Health `ok`, trạng thái Normal; contact point email mặc định, email thử gửi thành công |

Ghi chú: Edge Function chỉ gửi metric khi có request, nên lúc không có lưu lượng các ô dùng `rate()` hiện "No data"; Synthetic check giữ `readyz` được theo dõi liên tục.

### 10.1 Bảng chấm 10 tiêu chí (cuối)

| # | Tiêu chí | Trạng thái |
|---|---|---|
| 1 | JSON Logs | ✅ |
| 2 | Log Security | ✅ |
| 3 | Correlation ID | ✅ (log, Sentry, Tempo cùng trace ID) |
| 4 | RED/USE Metrics | ✅ RED từ Edge (OTLP), USE từ Supabase Metrics API |
| 5 | Golden Signals Dashboard | ✅ |
| 6 | Health Checks | ✅ (+ Synthetic check) |
| 7 | SLI/SLO | ✅ |
| 8 | Symptom Alerts | ✅ 3 alert + contact point email |
| 9 | Error Tracker | ✅ Web (source map); Edge gửi qua `waitUntil` |
| 10 | Log Retention | ✅ |

**10/10 đạt.**

## 11. Điểm Lighthouse chính thức (PageSpeed Insights, 2026-12-11)

Chủ dự án chạy tại pagespeed.web.dev lúc 14:02–14:08 ngày 2026-12-11, trên Production (commit của PR #116). PSI đo **lần đầu vào app** (không cache, chưa chọn ngôn ngữ) nên cả ba địa chỉ đều mở màn chọn ngôn ngữ — đúng trải nghiệm của du khách mới. Mobile của PSI giả lập máy tầm trung, 4G chậm, CPU chậm 4×.

| Trang | Hiệu suất Mobile | Hiệu suất Desktop | Hỗ trợ tiếp cận | Phương pháp hay nhất | SEO |
|---|---|---|---|---|---|
| Danh mục `/` | **96** | **100** | 100 | 100 | 83 |
| Chi tiết tuyến `/routes/{id}` | **94** | **100** | 100 | 100 | 83 |
| Gợi ý tuyến `/recommend` | **97** | **100** | 100 | 100 | 83 |

- Link kiểm chứng (Danh mục, Mobile): https://pagespeed.web.dev/analysis/https-cuc-phuong-innovation-vercel-app/s0q78ucysn82vcoxptdgjo?form_factor=mobile
- Mỗi trang chạy 1 lần; điểm PSI dao động khoảng ±5 giữa các lần chạy.
- "Duyệt web bằng tác nhân" (2/4) là nhóm thông tin mới của Lighthouse, không có điểm 0–100, không tính vào bốn nhóm trên.
- Chênh lệch với §5/§8.3 (LCP 5–7 s): §5/§8.3 đo trên mạng **3G** (Fast/Slow) bằng Playwright, khắc nghiệt hơn mạng 4G chậm của PSI. Hai cách đo bổ sung cho nhau: PSI là điểm chuẩn so sánh được, §5/§8.3 cho thấy trải nghiệm ở vùng sóng yếu trong rừng.

### 11.1 Chẩn đoán của PSI (Danh mục, Mobile) và xử lý

| Mục | PSI ước tính | Xử lý |
|---|---|---|
| **SEO 83**: thiếu `meta description`; `robots.txt` không hợp lệ (rewrite SPA trả về trang HTML) | — | ✅ Đã sửa: thêm `meta description` trong `index.html`, thêm `public/robots.txt` (`Disallow: /admin`). Vercel phục vụ file tĩnh trước rewrite. Đo lại sau deploy PR #117: SEO **100** (§11.2) |
| Giảm JavaScript không dùng đến | 114 KiB | Đề xuất: tách code (lazy-load) các màn sau màn chọn ngôn ngữ. Cần đo trước/sau; lợi ích lớn nhất ở mạng 3G (§5) |
| Yêu cầu chặn hiển thị | 170 ms | Đề xuất: CSS khởi động nhỏ, cân nhắc nhúng CSS tới hạn. Tác động điểm nhỏ |
| Phát hiện yêu cầu LCP / Cây phụ thuộc mạng | — | Đề xuất: `preload` ảnh nền màn chọn ngôn ngữ để trình duyệt tải sớm, không đợi JS |
| Cải thiện phân phối hình ảnh | 21 KiB | Nhỏ; ảnh nội dung lớn đã ghi ở P1 (§8.4), chủ dự án hoãn |

### 11.2 Đo lại sau PR #117/#118 (2026-12-11)

| Trang | Hiệu suất Mobile | Hỗ trợ tiếp cận | Phương pháp hay nhất | SEO |
|---|---|---|---|---|
| Danh mục `/` (14:23) | **98** | 100 | 100 | **100** |
| Chi tiết tuyến `/routes/{id}` (22:31) | **97** | 100 | 100 | **100** |
| Gợi ý tuyến `/recommend` (22:32) | **95** | 100 | 100 | **100** |

Link kiểm chứng (Mobile):
- Danh mục: https://pagespeed.web.dev/analysis/https-cuc-phuong-innovation-vercel-app/grmij9sugngv0gv0uqb0ix?form_factor=mobile
- Chi tiết tuyến: https://pagespeed.web.dev/analysis/https-cuc-phuong-innovation-vercel-app-routes-81ce6b0e-ac90-4595-aca6-8a59dd669d34/vnppolaj7bdfitwedgcijv?form_factor=mobile
- Gợi ý tuyến: https://pagespeed.web.dev/analysis/https-cuc-phuong-innovation-vercel-app-recommend/tfmneznbykkxgijus10653?form_factor=mobile

Qua 5 lần đo Mobile trong ngày (2 đợt), Hiệu suất nằm trong khoảng **94–98**; Desktop 100 ở mọi trang. Ba nhóm còn lại đều **100**.

Phát hiện thêm: trên trình duyệt **đã cài service worker**, mở `/robots.txt` hiện trang lỗi 404 của app, vì `navigateFallback` của Workbox thay mọi lượt điều hướng bằng app shell. Crawler và PSI không có service worker nên không bị ảnh hưởng (server trả `200 text/plain`). Đã sửa trong PR #118 và xác nhận trên Production (trình duyệt có service worker mở `/robots.txt` thấy đúng 2 dòng): `navigateFallbackDenylist: [/^\/robots\.txt$/]` trong `vite.config.ts`. Chỉ loại đúng `robots.txt`, không loại theo đuôi file, để không chặn nhầm route `/q/{qrIdentifier}`.

## Phụ lục A — Lệnh đã chạy

```powershell
git checkout main; git pull                       # 0d36e8a
npm ci                                            # đồng bộ node_modules với lockfile (thiếu @sentry/react sau PR #108)
supabase start; supabase db reset; supabase test db
deno test supabase/functions
supabase functions serve --env-file supabase/functions/.env
$env:M03_LOCAL_STACK='1'; npx vitest run src/modules/m03/api/supabaseAdminApi.contract.local.test.ts
$env:PW_LOCAL_STACK='1'; npx playwright test --project=m03-local-stack --workers=1
$env:PW_LOCAL_STACK='1'; npx playwright test --project=m01-local-stack --workers=1
$env:PW_LOCAL_STACK='1'; npx playwright test --project=m02-local-stack --workers=1
# Dữ liệu tải: select test_support.perf_world();  — dọn: select test_support.reset_m03();
# Load test: node load.mjs (STAGE_S=60, 20→35→50 VU)
# PWA: vite build --outDir dist-perf (VITE_FEATURE_MASCOT=on); vite preview --port 4180; node vitals.cjs
```

Script đo (`load.mjs`, `vitals.cjs`, `cls.cjs`) nằm trong thư mục tạm của phiên làm việc, không đưa vào repo. Có thể đưa vào `scripts/perf/` nếu muốn chạy lại định kỳ.
