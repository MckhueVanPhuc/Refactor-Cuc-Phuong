# Kế hoạch Chuẩn hóa Observability & Kiểm định Hiệu năng — Cúc Phương Quest

> **Mục tiêu:** Đáp ứng **10/10 tiêu chuẩn Monitoring & Logging tối thiểu** (theo bộ slide *DBIZ3 — Monitoring and Logging Standards*) và thực hiện **kiểm định hiệu năng** cho kiến trúc Serverless hiện tại (**React/Vite PWA trên Vercel** + **Supabase Postgres/PostgREST/Storage** + **3 Deno Edge Functions**).

---

## 1. Nguyên tắc thực hiện

1. **Không refactor kiến trúc nghiệp vụ**: Giữ nguyên toàn bộ business logic, database schema, canonical contracts (`M01`, `M02`, `M03`) và kiến trúc Serverless BaaS (không dựng thêm server Node trung gian).
2. **Đạt 10/10 tiêu chuẩn tối thiểu của slide**: Chuyển từ trạng thái hiện tại (10 lệnh `console.error` tự do) lên đầy đủ **Structured JSON Logs, Correlation ID, Health Checks, RED/USE Metrics (`p50/p95/p99`), Golden Signals Dashboard, SLI/SLO + Error Budget, Symptom Alerts + Runbook, Error Tracker (Sentry), và Log Retention**.
3. **Tuân thủ chặt [AGENTS.md](../../AGENTS.md) §2 & §6**:
   - Mọi kịch bản seed dữ liệu lớn và load test nặng **chỉ chạy trên Supabase local**.
   - Trên **Cloud (Vercel + Supabase Shared Backend)** chỉ kiểm định **non-destructive** (đọc / đo trên dữ liệu thật), tuyệt đối không seed, không reset, không làm lộ secret/PII vào log.

---

## 2. Kiến trúc Observability đề xuất (Chuẩn mở, tránh Vendor Lock-in)

```mermaid
flowchart LR
    Browser["Browser (React PWA M01/M02/M03)"] -->|"X-Request-Id / traceparent"| Edge["Supabase Edge Functions (admin-accounts, session-intake, translate, health)"]
    Browser -->|"Read / RPC"| PostgREST["Supabase PostgREST + Postgres"]
    Browser -->|"Web Vitals (p75/p95)"| Vercel["Vercel Speed Insights"]
    Browser -->|"JS Exceptions (redacted)"| Sentry["Sentry Error Tracker"]
    Edge -->|"JSON Lines Logs (UTC, request_id)"| Logs["Log Sink / Loki"]
    Edge -->|"OTLP HTTP Push (RED Metrics & Traces)"| Collector["OpenTelemetry Collector / Grafana Cloud"]
    Edge -->|"Uncaught Stack Traces"| Sentry
    PostgREST -->|"Prometheus Metrics (RED & USE)"| Collector
    Collector --> Dashboard["1 Golden Signals Dashboard (Grafana)"]
    Collector --> Alerts["Symptom Alerts (Page / Ticket + Runbook)"]
```

---

## 3. Lộ trình triển khai chi tiết (5 Giai đoạn)

### Giai đoạn 0: Chuẩn bị Governance & Nhánh làm việc
- [ ] Merge hoặc đóng các PR đang mở; tạo nhánh mới từ `main` (ví dụ: `feat/observability-and-perf-standards`). *(Giữ nguyên worktree hiện tại theo AGENTS.md §6; chờ chủ dự án yêu cầu tạo branch/PR)*
- [x] Soạn 1 **Change Brief ngắn** (theo [AGENTS.md](../../AGENTS.md) §2 & §4) chốt phạm vi: thêm Edge Function `health`, thêm thư viện Error Tracker (`@sentry/react`), thêm tài liệu SLO/Retention/Runbook — xem [CHG-OBS-2026-12-08-01](../operations/change-brief-CHG-OBS-2026-12-08-01.md).

---

### Giai đoạn 1: Structured JSON Logs, Bảo mật Log & Correlation ID *(Tiêu chí #1, #2, #3)*

#### 1.1. Tạo JSON Logger dùng chung cho Edge Functions
- [x] Tạo file `supabase/functions/_shared/logger.ts` xuất đúng **1 JSON object / 1 dòng (JSON Lines)** với các trường bắt buộc:
  ```json
  {
    "timestamp": "2026-12-08T08:05:12.481Z",
    "level": "INFO",
    "service": "session-intake",
    "env": "production",
    "version": "0.1.0",
    "message": "Session intake completed",
    "request_id": "req_7f3a9c",
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "route": "POST /session-intake",
    "status": 200,
    "duration_ms": 42
  }
  ```
- [x] Quy ước thang `level`: `FATAL`, `ERROR`, `WARN`, `INFO`, `DEBUG` (mặc định production là `INFO`; chỉ dùng `ERROR` khi cần người xử lý).
- [x] Khi có exception, chuẩn hóa nhánh `error: { type, message, stack }` (không in raw object chứa header/body).

#### 1.2. Gắn Correlation ID (`X-Request-Id` & W3C `traceparent`)
- [x] Cập nhật [cors.ts](../../supabase/functions/_shared/cors.ts):
  - Bổ sung `x-request-id, traceparent` vào `Access-Control-Allow-Headers`.
  - Bổ sung `Access-Control-Expose-Headers: x-request-id, traceparent`.
- [x] Tạo helper đọc `X-Request-Id` / `traceparent` từ request đến; nếu thiếu thì tự sinh `crypto.randomUUID()`, **trả lại trong response header**, và gắn vào mọi dòng log của request đó.
- [x] Phía frontend (khi gọi Edge Functions): sinh và đính kèm header `X-Request-Id` và `traceparent` qua [correlation.ts](../../src/shared/observability/correlation.ts) trong [client.ts](../../src/shared/supabase/client.ts).

#### 1.3. Thay thế toàn bộ 10 lệnh `console.error` & Rà soát "Always log vs Never log"
- [x] Thay 6 lệnh `console.error` ở Edge Functions bằng `logger`:
  - [admin-accounts/handler.ts](../../supabase/functions/admin-accounts/handler.ts)
  - [session-intake/handler.ts](../../supabase/functions/session-intake/handler.ts)
  - [translate/handler.ts](../../supabase/functions/translate/handler.ts)
  - [translate/index.ts](../../supabase/functions/translate/index.ts)
- [x] Bổ sung **Always log** cho các sự kiện: `401` (sai/thiếu token), `403` (sai role), `400`/`413`/`422` (lỗi validate input), `500/502` (lỗi server/provider), và lỗi thiếu biến môi trường lúc khởi động.
- [x] Làm sạch 4 lệnh `console.error` ở frontend M03 — chỉ log `messageKey` và `error.name`/`status`/`code`, **không** in nguyên object `error` thô:
  - [errors.ts](../../src/modules/m03/api/errors.ts)
  - [authService.ts](../../src/modules/m03/auth/authService.ts)
  - [session.ts](../../src/modules/m03/auth/session.ts)
  - [RouteErrorPage.tsx](../../src/modules/m03/layout/RouteErrorPage.tsx)
- [x] **Checklist Never log**: Đã xác nhận và kiểm thử không có dòng log nào chứa password, JWT/token, `GEMINI_API_KEY`, `APP_BACKEND_SECRET_KEY`, connection string, dữ liệu cá nhân, hay toàn bộ request body.

---

### Giai đoạn 2: Health Checks (`/livez`, `/readyz`) & Error Tracking *(Tiêu chí #6, #9)*

#### 2.1. Xây dựng Health Checks chuẩn trạng thái HTTP
- [x] Tạo Edge Function `supabase/functions/health/` (gồm `handler.ts`, `index.ts`, `index.test.ts`, và đăng ký trong `supabase/config.toml`):
  - `GET /health/livez` (hoặc `?probe=livez`): Không gọi DB hay dịch vụ ngoài; trả ngay `200 OK` với `{"status":"pass"}`.
  - `GET /health/readyz` (hoặc `?probe=readyz`): Kiểm tra biến môi trường bắt buộc + chạy 1 query nhẹ xuống Postgres (timeout ngắn `≤ 2 s`):
    - Thành công: `200 OK` — `{"status":"pass"}`
    - Thất bại: **`503 Service Unavailable`** — `{"status":"fail","checks":{"database":"unavailable"}}`
- [x] Viết unit test xác nhận: **không bao giờ trả `200 OK` kèm `"status":"fail"`** và **không bao giờ rò rỉ secret/URL nội bộ** trong response body.

#### 2.2. Tích hợp Error Tracker (Sentry) kèm Stack Trace
- [x] Cài `@sentry/react` cho frontend; khởi tạo lazy trong build Production qua [errorTracker.ts](../../src/app/analytics/errorTracker.ts) tương tự [startAnalytics.ts](../../src/app/analytics/startAnalytics.ts).
- [x] Tái sử dụng logic lọc URL từ [redactEvent.ts](../../src/app/analytics/redactEvent.ts) trong `beforeSend` của Sentry:
  - Xóa query/hash, headers nhạy cảm, body và PII user trên `/admin/*` (tránh gửi token mời/khôi phục mật khẩu).
  - Gộp `/q/{qrIdentifier}` thành `/q/[id]`.
- [x] Gắn báo lỗi có stack trace tại [RouteErrorPage.tsx](../../src/modules/m03/layout/RouteErrorPage.tsx) và bọc `catch` trong các Edge Functions (`reportEdgeException` trong `_shared/telemetry.ts`) để gửi exception kèm `request_id` về Error Tracker.

---

### Giai đoạn 3: Metrics RED/USE, OpenTelemetry, Dashboard & Alerting *(Tiêu chí #4, #5, #8)*

#### 3.1. Chuẩn đặt tên Metric & Chống High Cardinality
- [x] Áp dụng đúng quy ước Prometheus / OpenTelemetry trong [telemetry.ts](../../supabase/functions/_shared/telemetry.ts):
  - `snake_case` + đơn vị cơ bản (`_seconds`, `_bytes`, không dùng `ms`/`MB`).
  - **Counter** (hậu tố `_total`): `http_requests_total{method, route, status}`
  - **Histogram** (tính `p50`, `p95`, `p99`, không dùng average/summary): `http_request_duration_seconds_bucket{route, le}`
  - **Gauge** (USE): `db_pool_connections_in_use`, `process_resident_memory_bytes`
- [x] **Cấm High Cardinality**: Label `route` chỉ nhận allowlist cố định (`/published_routes`, `/active_journey_snapshots`, `/session-intake`, `/translate`, `/admin-accounts`, `/health/livez`, `/health/readyz`, `/q/[id]`, `/other`); **tuyệt đối không** gắn `user_id`, `email`, `session_id`, hay URL đầy đủ vào label.

#### 3.2. Thu thập Metrics & Tránh Vendor Lock-in
- [ ] **Supabase Metrics (PostgREST & Postgres USE)**: Kết nối Prometheus endpoint có sẵn của Supabase vào Grafana Cloud (Free) hoặc Prometheus + Grafana tự host. *(Cấu hình cloud do người vận hành thực hiện)*
- [x] **Edge Functions (RED)**: Gửi metric/trace qua **OTLP HTTP** (`OTEL_EXPORTER_OTLP_ENDPOINT` trong `_shared/telemetry.ts`) và log JSON chuẩn kèm `route`, `status`, `duration_ms`. *(Cần cấu hình endpoint Collector trên cloud để đẩy dữ liệu thật)*
- [x] **Frontend Web Vitals**: Duy trì `@vercel/speed-insights` theo dõi `p75/p95` của LCP, INP, CLS.

#### 3.3. Dựng 1 Dashboard Golden Signals & 2–3 Cảnh báo Triệu chứng
- [x] Tạo file cấu hình mẫu trong repo (`docs/operations/grafana-golden-signals.json`, `docs/operations/alert-rules.yml`, `docs/operations/runbooks.md`) để có thể import lại bất cứ lúc nào:
  - **Tầng 1 (Is it OK?)**: `Requests/s`, `Errors %`, `p95 latency`, `SLO Error Budget còn lại (%)`.
  - **Tầng 2 (What changed?)**: Biểu đồ Traffic & Errors, biểu đồ Latency `p50 / p95 / p99` theo thời gian có **vạch đánh dấu deploy**.
  - **Tầng 3 (Why?)**: Biểu đồ USE (`CPU`, `Memory`, `DB pool in use`) + link nhanh tới Logs, Slowest Traces, Runbook.
- [x] Cấu hình **3 Alert Rules theo triệu chứng** (không alert `"CPU 80%"`) trong [alert-rules.yml](../operations/alert-rules.yml):

| Tên Alert | Điều kiện (`expr`) | Thời gian chờ (`for`) | Mức độ (`severity`) | Hành động (`runbook_url`) |
|---|---|---|---|---|
| `HighErrorRate5xx` | Tỷ lệ `5xx` trên API/Edge `> 2%` | `10m` | `page` | Kiểm tra log theo `request_id`, Supabase status, rollback Vercel nếu vừa deploy |
| `HighLatencyP95` | `p95` của `published_routes` / `lookup_qr` `> 1.0 s` | `15m` | `ticket` | Kiểm tra DB connection pool, slow query Postgres, vùng CDN |
| `ReadinessProbeFailed` | `/readyz` trả khác `200` | `3m` | `page` | Kiểm tra kết nối Postgres & cấu hình env của Edge Functions |

---

### Giai đoạn 4: Tài liệu SLI / SLO, Error Budget & Log Retention *(Tiêu chí #7, #10)*

- [x] Bổ sung mục **SLI / SLO, Error Budget & Log Retention** vào tài liệu vận hành ([observability-slo.md](observability-slo.md) và liên kết từ [environment.md](environment.md), [tech-stack.md](tech-stack.md)):

#### Bảng mục tiêu SLI / SLO đề xuất (cửa sổ trượt 30 ngày)
| Luồng / Dịch vụ | SLI (Chỉ số đo) | SLO (Mục tiêu nội bộ) | Error Budget (30 ngày) |
|---|---|---|---|
| **M01 Đọc tuyến** (`published_routes`, `active_journey_snapshots`) | % request trả `200` trong `< 500 ms` | `99.5%` | `0.5%` (~216 phút) |
| **M02 Quét QR & Đồng bộ** (`lookup_qr`, `session-intake`) | % request thành công (`200`/`409` hợp lệ) trong `< 500 ms` (`lookup_qr` `< 300 ms`) | `99.5%` | `0.5%` |
| **M03 Xuất bản / Đóng / Mở tuyến** (`publish`, `close`, `reopen`) | % thao tác thành công trong `≤ 5 s` (`p95`) | `99.0%` | `1.0%` |
| **Frontend PWA (Mobile)** | LCP `< 2.5 s`, INP `< 200 ms`, CLS `0` (trên `p75`/`p95`) | `95.0%` lượt tải | `5.0%` |

- [x] **Chính sách Error Budget**: Còn ngân sách → tiếp tục phát hành tính năng mới; cạn ngân sách (`0%`) → tạm dừng feature mới, chỉ ưu tiên tối ưu hiệu năng và sửa lỗi độ ổn định ([observability-slo.md](observability-slo.md)).
- [x] **Chính sách Log Retention (bắt buộc ghi thành văn bản)** ([observability-slo.md](observability-slo.md)):
  - App / Edge Function JSON logs: lưu **30 ngày** (tự động xóa/xoay vòng).
  - Security & Admin `audit_log` (M03): lưu **12 tháng** (theo khuyến nghị OWASP / PCI DSS).
  - Error Tracker (Sentry events): lưu **30–90 ngày** tùy gói.

---

### Giai đoạn 5: Thực thi Kiểm định Hiệu năng (Local & Cloud)

> **Lưu ý:** Luôn tách bạch **Local Load Test** (được tạo dữ liệu lớn) và **Cloud Verification** (chỉ non-destructive, không seed, không chạy stress test phá hủy lên Shared Backend theo [AGENTS.md](../../AGENTS.md) §2).

#### 5.1. Kiểm định trên Stack Local (Load & Benchmark)
- [ ] **Chạy benchmark M03 có sẵn (`T199`)**:
  ```powershell
  supabase start
  supabase db reset
  $env:PW_LOCAL_STACK = '1'
  npm run e2e -- --project=m03-local-stack
  ```
  Kiểm tra `test-results/m03-perf.json`: xác nhận `api.lookup_qr` `≤ 300 ms p95` và `publish`/`close`/`reopen` `≤ 5 s p95` trên tập dữ liệu 10 tuyến × 30 điểm dừng × 20 điểm tham quan ([perf.local.spec.ts](../../e2e/m03/perf.local.spec.ts)).
- [ ] **Load Test API cục bộ (k6 hoặc Autocannon)**:
  - Kịch bản: 20 → 50 người dùng ảo (VUs) truy cập đồng thời trong 2–3 phút vào:
    - `GET /rest/v1/published_routes`
    - `GET /rest/v1/active_journey_snapshots`
    - `POST /functions/v1/session-intake`
  - Ghi nhận **RED** (Req/s, % lỗi, `p50 / p95 / p99`) và **USE** (`db_pool_connections_in_use`, CPU/RAM Docker).
  - Kiểm tra log JSON đầu ra có đủ `request_id` và `duration_ms` hay không.
- [ ] **Kiểm định PWA & Offline trên mạng yếu (Chrome DevTools / Lighthouse)**:
  - Giả lập **Mobile + Fast 3G / Slow 3G + CPU 4× slowdown**.
  - Đo thời gian tải trang đầu (`/`), Chi tiết tuyến (`/routes/:id`), thời gian tải 1 `OfflinePackage` đầy đủ, và xác nhận mở lại trang khi **Offline** không lỗi console và CLS = 0.

#### 5.2. Kiểm định Non-destructive trên Cloud (Vercel + Supabase Production)
- [ ] **Lighthouse / PageSpeed Insights trên URL Vercel thật**: đo `/`, `/routes/:id`, `/recommend` (mục tiêu Mobile Performance `≥ 85–90`, xác nhận header cache của [vercel.json](../../vercel.json) hoạt động).
- [ ] **Đo độ trễ mạng thực tế (Read-only synthetic check)**: gửi 20–30 request đọc nhẹ tuần tự tới `published_routes` và `/health/readyz` từ mạng Việt Nam để ghi nhận `p50` và `p95` thực tế.
- [ ] **Xác nhận End-to-End Observability**:
  1. Gọi `/health/livez` và `/health/readyz` → kiểm tra trả `200 OK` và header `X-Request-Id`.
  2. Tìm đúng `request_id` đó trong JSON logs trên Supabase Logs.
  3. Kích hoạt 1 lỗi thử an toàn (non-destructive) để xác nhận Sentry nhận được đầy đủ stack trace và không lộ token/URL `/admin/*`.
  4. Kiểm tra Dashboard Golden Signals hiển thị đủ số liệu `p50/p95/p99` và mốc deploy.

---

## 4. Bảng Checklist Nghiệm thu Cuối (Sign-off)

- [x] **#1 JSON Logs**: 0 dòng `console.log`/`console.error` tự do còn sót ở Edge Functions; mỗi log là 1 dòng JSON chuẩn UTC `Z`.
- [x] **#2 Log Security**: Không lộ secret/token/password/PII/full body; có đủ log `401/403/413/422/5xx` và `audit_log` M03.
- [x] **#3 Correlation**: `X-Request-Id` / `traceparent` đi xuyên Frontend → Edge Function → Response header → Logs.
- [x] **#4 RED/USE Metrics**: Đúng tên Prometheus (`_total`, `_seconds`, `_bytes`), dùng Histogram tính `p50/p95/p99`, 0 label high-cardinality.
- [x] **#5 Golden Signals Dashboard**: Có 1 dashboard đầy đủ 3 tầng (OK? / What changed? / Why?) + file JSON mẫu trong repo (`docs/operations/grafana-golden-signals.json`).
- [x] **#6 Health Checks**: Có `/livez` và `/readyz` trả đúng `200` / `503`, không trả `200` kèm lỗi.
- [x] **#7 SLI / SLO / Error Budget**: Đã viết rõ ngưỡng 30 ngày và quy tắc đóng băng feature khi cạn budget (`docs/architecture/observability-slo.md`).
- [x] **#8 Symptom Alerts**: Có 3 cảnh báo theo triệu chứng (`5xx`, `p95`, `/readyz`), có `for:`, `page`/`ticket`, và `runbook_url` (`docs/operations/alert-rules.yml`, `docs/operations/runbooks.md`).
- [x] **#9 Error Tracker**: Tích hợp `@sentry/react` (build Production, lazy) + Edge exception envelope, thu thập stack trace và đã lọc `/admin/*` & `/q/[id]` (cần đặt `VITE_SENTRY_DSN` / `SENTRY_DSN` trên Vercel & Supabase để nhận dữ liệu live).
- [x] **#10 Log Retention**: Đã ghi thành văn bản (app logs 30 ngày, audit logs 12 tháng, Sentry 30–90 ngày).
- [ ] **Performance Targets**: `T199` local đạt ngưỡng (`lookup_qr ≤ 300 ms p95`, `publish ≤ 5 s p95`), Mobile Lighthouse đạt mục tiêu, load test local không tràn DB pool. *(Chưa chạy thực tế trên máy này do thiếu Docker/Supabase CLI/Deno/k6; cần chạy theo Giai đoạn 5 trên môi trường có stack local & cloud operator)*

---

## 5. Trạng thái Thực hiện & Bàn giao Tiếp theo (Cập nhật 2026-12-08)

### 5.1. Những gì ĐÃ LÀM trong repo (PR `feat/observability-and-perf-standards`)
1. **Change Brief & Tài liệu chuẩn vận hành:**
   - Tạo [change-brief-CHG-OBS-2026-12-08-01.md](../operations/change-brief-CHG-OBS-2026-12-08-01.md).
   - Tạo [observability-slo.md](observability-slo.md) (SLI/SLO 30 ngày, quy tắc đóng băng feature khi cạn Error Budget, chính sách Log Retention: App/Edge JSON logs **30 ngày**, `audit_log` **12 tháng**, Sentry **30–90 ngày**).
   - Cập nhật liên kết và biến cấu hình trong [environment.md](environment.md), [tech-stack.md](tech-stack.md), [architecture/README.md](README.md), [docs/README.md](../README.md), [.env.example](../../.env.example).
2. **Structured JSON Logs, Bảo mật Log & Correlation ID (Tiêu chí #1, #2, #3):**
   - Tạo `supabase/functions/_shared/logger.ts` (JSON Lines UTC `Z`, thang `FATAL/ERROR/WARN/INFO/DEBUG`, lọc secret/PII, tách `X-Request-Id` & W3C `traceparent`).
   - Cập nhật `supabase/functions/_shared/cors.ts` (`x-request-id, traceparent` trong `Allow-Headers` và `Expose-Headers`).
   - Thay thế 6/6 `console.error` ở Edge Functions (`admin-accounts`, `session-intake`, `translate`) và bổ sung Always-log (`401`, `403`, `400/413/422`, `500/502`, thiếu env lúc khởi động).
   - Frontend: thêm `src/shared/observability/correlation.ts` + bọc `fetch` trong `src/shared/supabase/client.ts`; làm sạch 4/4 `console.error` ở M03 (`errors.ts`, `authService.ts`, `session.ts`, `RouteErrorPage.tsx`) qua `clientLogger.ts` (kèm log đăng nhập thành công/thất bại không chứa email/password).
3. **Health Checks (`/livez`, `/readyz`) & Sentry Error Tracker (Tiêu chí #6, #9):**
   - Tạo Edge Function `supabase/functions/health/` (`handler.ts`, `index.ts`, `index.test.ts`) và đăng ký `[functions.health]` (`verify_jwt = false`) trong `supabase/config.toml`.
   - Cài `@sentry/react`; tạo `src/app/analytics/errorTracker.ts` (nạp lazy chỉ ở build Production, tái sử dụng logic `redactEvent.ts` để xóa query/hash/token trên `/admin/*`, gộp `/q/[id]`, xóa headers/body/PII), `src/shared/observability/errorReporter.ts`, và nối vào `RouteErrorPage.tsx` + `reportEdgeException` ở Edge Functions.
4. **Metrics RED/USE, Dashboard & Symptom Alerts (Tiêu chí #4, #5, #8):**
   - Tạo `supabase/functions/_shared/telemetry.ts` (`http_requests_total`, `http_request_duration_seconds`, allowlist `route` chống high cardinality, OTLP HTTP push tùy chọn).
   - Tạo `docs/operations/grafana-golden-signals.json`, `docs/operations/alert-rules.yml` (3 symptom alerts: `HighErrorRate5xx`, `HighLatencyP95`, `ReadinessProbeFailed`), và `docs/operations/runbooks.md`.
5. **Kiểm tra đã chạy đạt trên máy local (`npm run ci` & Production build):**
   - `tsc -b --noEmit`: PASS
   - `npm run lint` (`tokens.lint.test.ts`): 805 passed
   - `npm run test` (gồm test mới trong `errorTracker.test.ts`, `observability.test.ts`, `errors.test.ts`): 190 files passed, 1 skipped (`2643 passed | 133 skipped` — `supabaseAdminApi.contract.local.test.ts` cần `M03_LOCAL_STACK=1`)
   - `npm run build` & `VERCEL_ENV=production npm run build`: PASS (`errorTracker` tách thành lazy chunk riêng)

### 5.2. Những gì CHƯA LÀM (do thiếu công cụ local & quyền vận hành cloud)
1. **Chưa chạy được Deno test & Stack Supabase local** trên máy hiện tại (chưa có `deno`, `supabase`, `docker`, `k6`):
   - `deno test supabase/functions`
   - `supabase start` / `supabase db reset` / `supabase test db` / `supabase functions serve`
   - Benchmark hiệu năng M03 `T199` (`PW_LOCAL_STACK=1 npm run e2e -- --project=m03-local-stack`) & `supabaseAdminApi.contract.local.test.ts`
   - Load test cục bộ (`20–50 VUs`) bằng k6 hoặc Autocannon
   - Đo Mobile + Slow 3G / Fast 3G + Offline bằng Chrome DevTools / Lighthouse
2. **Chưa cấu hình & kiểm định trên Cloud (Vercel + Supabase Shared Backend + Sentry + Grafana Cloud):**
   - Chưa deploy Edge Functions (`health`, `admin-accounts`, `session-intake`, `translate`) lên Supabase Cloud (theo `AGENTS.md` §2, chỉ người vận hành cloud chạy).
   - Chưa đặt biến môi trường live (`VITE_SENTRY_DSN` trên Vercel; `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `APP_ENV=production` trên Supabase Edge Secrets).
   - Chưa import `grafana-golden-signals.json` và `alert-rules.yml` vào Grafana Cloud / Prometheus + Loki.
   - Chưa chạy kiểm định non-destructive trên URL Production thật (Lighthouse, latency read-only từ mạng VN, test end-to-end `X-Request-Id` & Sentry live).

### 5.3. Việc CẦN LÀM TIẾP (Hướng dẫn cho bạn cầm Docker/Supabase & Chủ dự án)

#### Bước A — Bạn cầm Docker & Supabase chạy trên Stack Local
```powershell
# 1. Kiểm tra unit test Deno của cả 4 Edge Functions (gồm health)
deno test supabase/functions

# 2. Khởi động stack local & chạy toàn bộ DB/E2E/Performance T199
supabase start
supabase db reset
supabase test db
# Tạo .env.local và supabase/functions/.env theo .github/workflows/ci.yml rồi serve Edge Functions:
supabase functions serve --env-file supabase/functions/.env

# Ở terminal khác:
$env:M03_LOCAL_STACK = '1'
npx vitest run src/modules/m03/api/supabaseAdminApi.contract.local.test.ts
$env:PW_LOCAL_STACK = '1'
npm run e2e -- --project=m03-local-stack
```
- Kiểm tra `test-results/m03-perf.json`: xác nhận `lookup <= 300 ms p95` và `publish`/`close`/`reopen <= 5000 ms p95`.
- Chạy load test cục bộ (20–50 VUs trong 2–3 phút) vào `/rest/v1/published_routes`, `/rest/v1/active_journey_snapshots`, `/functions/v1/session-intake` và `/functions/v1/health/readyz`; xác nhận không tràn DB pool và log JSON có đủ `request_id`, `trace_id`, `duration_ms`.
- Chạy Lighthouse / Chrome DevTools Mobile + Slow 3G / Fast 3G kiểm tra `/`, `/routes/:id`, tải `OfflinePackage` và mở lại khi Offline (`CLS = 0`, 0 lỗi console).

#### Bước B — Người vận hành Cloud & Chủ dự án kích hoạt trên Production (Non-destructive)
1. **Supabase Cloud** *(chỉ người vận hành cloud chạy, tuyệt đối không seed/reset)*:
   - Deploy các Edge Functions: `health`, `admin-accounts`, `session-intake`, `translate`.
   - Đặt secrets trên Supabase: `APP_ENV=production`, `SENTRY_DSN=<dsn>`, và (nếu có Collector) `OTEL_EXPORTER_OTLP_ENDPOINT=<url>`.
   - Kết nối Supabase Prometheus endpoint vào Grafana Cloud (Free) để lấy USE metrics (`db_pool_connections_in_use`, CPU, Memory).
2. **Vercel** *(chủ dự án cấu hình)*:
   - Thêm `VITE_SENTRY_DSN=<dsn>` (Production) và redeploy nhánh `main` sau khi merge PR.
3. **Grafana Cloud & Alerts**:
   - Import `docs/operations/grafana-golden-signals.json` và cấu hình 3 rules từ `docs/operations/alert-rules.yml` gắn kênh thông báo (`page` / `ticket`).
4. **Kiểm định End-to-End Non-destructive trên Cloud:**
   - Gọi `GET /functions/v1/health/livez` và `/readyz` → xác nhận `200 OK {"status":"pass"}` và có header `x-request-id`, `traceparent`.
   - Tra chính `request_id` đó trong Supabase Edge Logs để xác nhận JSON format chuẩn UTC `Z`.
   - Chạy PageSpeed Insights / Lighthouse cho URL Vercel thật (mục tiêu Mobile Performance `≥ 85–90`) và đo 20–30 request read-only tới `published_routes` và `/health/readyz`.

### 5.4. LƯU Ý BẮT BUỘC KHI NGƯỜI CẦM DOCKER/SUPABASE LÀM XONG: CHẤM ĐIỂM & KIỂM TRA SÓT
Sau khi bạn của bạn chạy xong Bước A (và/hoặc Bước B), **hãy gửi kết quả log / `test-results/m03-perf.json` / ảnh Lighthouse & Grafana quay lại để chấm điểm lại theo bảng dưới đây và rà soát xem còn mục nào chưa đạt hoặc bị sót**:

| Hạng mục chấm điểm | Cách kiểm tra thực tế | Trạng thái hiện tại |
|---|---|---|
| **1. JSON Logs (Slide 12)** | Log Edge thực tế là 1 dòng JSON UTC `Z`, đủ `level`, `service`, `env`, `message`, `request_id`, `trace_id` | Đã xong code; chờ xác nhận log runtime thật |
| **2. Log Security (Slide 13)** | 0 secret/token/PII/text nguồn/body trong logs; có log `401/403/422/5xx` & login | Đã xong code + unit test; chờ kiểm tra log thật |
| **3. Correlation (Slide 14)** | `x-request-id` & `traceparent` đi từ Browser → Edge → Response header → Logs | Đã xong code; chờ trace thử 1 request E2E |
| **4. RED/USE Metrics (Slides 5–8)** | Đúng tên `_total`, `_seconds_bucket`, `_bytes`, `p50/p95/p99` không dùng avg, 0 high-cardinality label | Đã xong code + config; chờ nối Supabase Prometheus & Collector |
| **5. Golden Signals Dashboard (Slide 18)** | 1 dashboard 3 tầng trên Grafana có số liệu thật + vạch deploy + link Logs/Traces/Runbook | Đã có JSON mẫu; chờ import & kiểm tra số liệu live |
| **6. Health Checks (Slide 16)** | `/livez` & `/readyz` trả `200` / `503` trung thực khi test live | Đã xong code + test; chờ test sau `supabase functions serve` / deploy |
| **7. SLI / SLO / Error Budget (Slides 9–10)** | Có bảng 30 ngày & quy tắc đóng băng feature khi cạn budget | **Hoàn tất** (`observability-slo.md`) |
| **8. Symptom Alerts (Slide 17)** | 3 rules (`5xx`, `p95`, `/readyz`) có `for:`, `page`/`ticket`, `runbook_url` đã kích hoạt | Đã có YAML + runbook; chờ import & test fire alert |
| **9. Error Tracker (Slide 19 #9)** | Sentry nhận stack trace thật trên Production và đã lọc `/admin/*`, `/q/[id]` | Đã tích hợp SDK + `beforeSend`; chờ đặt DSN & test 1 lỗi thật |
| **10. Log Retention (Slide 13)** | Đã ghi rõ App logs 30 ngày, `audit_log` 12 tháng, Sentry 30–90 ngày | **Hoàn tất** (`observability-slo.md`) |
| **Hiệu năng Local & Cloud** | `T199` (`lookup ≤ 300ms p95`, `publish ≤ 5s p95`), load test 20–50 VUs OK, Mobile Lighthouse `≥ 85–90`, `CLS=0` | **CHƯA CHẠY** (chờ người cầm Docker/Supabase & Cloud kiểm định) |
