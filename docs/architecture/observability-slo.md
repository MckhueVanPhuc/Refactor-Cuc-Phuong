# Observability, SLI/SLO, Error Budget & Log Retention — Cúc Phương Quest

Tài liệu vận hành chuẩn hóa theo **10/10 tiêu chuẩn Monitoring & Logging tối thiểu** (*DBIZ3 — Monitoring and Logging Standards*) và [Kế hoạch Chuẩn hóa Observability & Kiểm định Hiệu năng](performance-observability-plan.md) (Change Brief [CHG-OBS-2026-12-08-01](../operations/change-brief-CHG-OBS-2026-12-08-01.md)).

---

## 1. SLI, SLO, SLA và Chính sách Error Budget

- **SLI (Service Level Indicator):** Tỷ lệ sự kiện tốt trên tổng số sự kiện hợp lệ.
- **SLO (Service Level Objective):** Mục tiêu độ tin cậy nội bộ trên cửa sổ trượt **30 ngày**.
- **SLA (Service Level Agreement):** Cam kết đối ngoại (nếu có); nguyên tắc bắt buộc là giữ **SLO chặt hơn SLA** (ví dụ SLO `99.5%` trước ngưỡng SLA `99.0%`) để nhận cảnh báo trước khi vi phạm cam kết.

### 1.1 Bảng mục tiêu SLI / SLO đề xuất (cửa sổ trượt 30 ngày)

| Luồng / Dịch vụ | SLI (Chỉ số đo) | SLO (Mục tiêu nội bộ) | Error Budget (30 ngày) |
|---|---|---|---|
| **M01 Đọc tuyến** (`published_routes`, `active_journey_snapshots`) | % request trả `200` trong `< 500 ms` | `99.5%` | `0.5%` (~216 phút gián đoạn tương đương) |
| **M02 Quét QR & Đồng bộ** (`lookup_qr`, `session-intake`) | % request thành công (`200`/`409` hợp lệ) trong `< 500 ms` (`lookup_qr` `< 300 ms`) | `99.5%` | `0.5%` (~216 phút) |
| **M03 Xuất bản / Đóng / Mở tuyến** (`publish`, `close`, `reopen`) | % thao tác thành công trong `≤ 5 s` (`p95`) | `99.0%` | `1.0%` (~432 phút) |
| **Frontend PWA (Mobile)** | LCP `< 2.5 s`, INP `< 200 ms`, CLS `0` (trên `p75`/`p95`) | `95.0%` lượt tải | `5.0%` |

### 1.2 Chính sách Error Budget (Ví dụ vận hành)

Giả sử lưu lượng 30 ngày là `2,000,000` request với SLO `99.5%`:
- Ngân sách lỗi cho phép = `0.5% × 2,000,000 = 10,000` request lỗi.
- **Khi còn Error Budget (`> 0%`):** Tiếp tục phát hành tính năng mới theo lộ trình.
- **Khi cạn Error Budget (`0%`):** **Đóng băng phát hành tính năng mới**, chỉ tập trung tối ưu hiệu năng, sửa lỗi độ ổn định và khắc phục nguyên nhân gốc rễ.

---

## 2. Chuẩn Logging, Bảo mật Log & Thời gian Lưu trữ (Retention)

### 2.1 Thang mức Log (RFC 5424 / OpenTelemetry)

| Mức độ | Khi nào dùng | Mặc định Production |
|---|---|---|
| `FATAL` | Ứng dụng/function không thể tiếp tục (ví dụ thiếu biến môi trường khởi động) | Bật |
| `ERROR` | Một request hoặc tác vụ thất bại cần người xử lý (`500`, `502`, `/readyz` fail) | Bật |
| `WARN` | Bất thường nhưng đã được xử lý (`401`, `403`, `400`/`413`/`422` validation fail, `409` conflict, login sai) | Bật |
| `INFO` | Sự kiện nghiệp vụ bình thường (`session-intake` thành công, đăng nhập thành công, readiness pass) | **Mặc định Production** |
| `DEBUG` | Chi tiết cho lập trình viên (chỉ bật ngắn hạn khi điều tra sự cố, rồi tắt) | Tắt ở Production |

### 2.2 Định dạng Structured JSON Lines & Correlation

- Mọi log của Edge Functions (`supabase/functions/_shared/logger.ts`) xuất đúng **1 JSON object / 1 dòng** với các trường: `timestamp` (UTC ISO 8601 kết thúc bằng `Z`), `level`, `service`, `env`, `version`, `message` (ngắn, cố định), `request_id`, `trace_id`, cùng ngữ cảnh an toàn (`route`, `status`, `duration_ms`, `error: { type, message, stack }`).
- Frontend (`createSupabaseClient()`) tự gắn header `X-Request-Id` và W3C `traceparent` (`00-<trace_id>-<span_id>-01`) trên mọi request sang Supabase; Edge Functions đọc, tái sử dụng và trả lại trong response header (`Access-Control-Expose-Headers: x-request-id, traceparent`).

### 2.3 Always Log vs Never Log

- **Always Log:** Đăng nhập thành công/thất bại, từ chối truy cập (`401`, `403`), lỗi validate input (`400`/`413`/`422`), lỗi server/provider (`500`/`502`), khởi động/thiếu cấu hình, thao tác quản trị (`audit_log` M03).
- **Never Log:** Mật khẩu (kể cả mật khẩu nhập sai), JWT/session token/API key (`GEMINI_API_KEY`, `APP_BACKEND_SECRET_KEY`), connection string/secrets, dữ liệu cá nhân (SĐT, email cá nhân trong log hệ thống, số giấy tờ), nội dung text nguồn dịch hoặc toàn bộ request body.
- **Error Tracker (Sentry):** Nạp lazy ở build Production; `beforeSend` xóa `query_string`, `hash`, `headers` nhạy cảm, `request.data`, PII user trên `/admin/*` (tránh token mời/khôi phục), và gộp `/q/{qrIdentifier}` thành `/q/[id]`.

### 2.4 Chính sách Lưu trữ Log (Log Retention Policy)

| Loại Log / Sự kiện | Thời gian lưu trữ | Cơ chế & Tham chiếu |
|---|---|---|
| **App / Edge Function JSON Logs** | **30 ngày** | Tự động xoay vòng / xóa sau 30 ngày |
| **Security & Admin `audit_log` (M03)** | **12 tháng** | Lưu trong Postgres theo khuyến nghị OWASP A09:2021 & PCI DSS v4.0 req. 10.5.1 |
| **Error Tracker Events (Sentry)** | **30–90 ngày** | Theo gói Sentry đang dùng; chỉ giữ stack trace đã lọc PII/secret |

---

## 3. Chuẩn Metrics (RED / USE), Health Checks & Dashboard

- **Quy ước Prometheus (`supabase/functions/_shared/telemetry.ts`):** `snake_case`, đơn vị cơ bản (`_seconds`, `_bytes`), Counter kết thúc bằng `_total`:
  - `http_requests_total{method, route, status}` (Counter)
  - `http_request_duration_seconds_bucket{route, le}` (Histogram để tính `p50`, `p95`, `p99` — không dùng average hay summary)
  - `db_pool_connections_in_use`, `process_resident_memory_bytes` (Gauge cho USE)
- **Chống High Cardinality:** Label `route` chỉ nhận allowlist cố định (`/published_routes`, `/active_journey_snapshots`, `/session-intake`, `/translate`, `/admin-accounts`, `/health/livez`, `/health/readyz`, `/q/[id]`, `/other`). Tuyệt đối không đưa `user_id`, `email`, `session_id` hoặc URL đầy đủ vào metric label.
- **Health Checks (`supabase/functions/health/`):**
  - `GET /functions/v1/health/livez`: kiểm tra tiến trình sống, không gọi DB, trả `200 OK` `{"status":"pass"}`.
  - `GET /functions/v1/health/readyz`: kiểm tra config bắt buộc và DB (`timeout ≤ 2 s`), trả `200 OK` `{"status":"pass"}` hoặc **`503 Service Unavailable`** `{"status":"fail","checks":{"database":"unavailable"}}`. Không bao giờ trả `200` kèm `"status":"fail"`.
- **Dashboard & Alerting:** Mẫu Grafana 3 tầng tại [grafana-golden-signals.json](../operations/grafana-golden-signals.json), 3 cảnh báo triệu chứng tại [alert-rules.yml](../operations/alert-rules.yml), và hướng dẫn xử lý tại [runbooks.md](../operations/runbooks.md).

---

## 4. Quy trình Kiểm định Hiệu năng (Local vs Cloud)

Tuân thủ [AGENTS.md](../../AGENTS.md) §2 & [Environment Configuration](environment.md):

1. **Stack Local (được phép tạo dữ liệu lớn & load test):**
   - Benchmark M03 `T199` (`e2e/m03/perf.local.spec.ts`): `supabase start` → `supabase db reset` → `$env:PW_LOCAL_STACK='1'; npm run e2e -- --project=m03-local-stack`, xác nhận `lookup_qr ≤ 300 ms p95` và `publish`/`close`/`reopen ≤ 5 s p95`.
   - Load test cục bộ (`20–50 VUs`, 2–3 phút) vào `/rest/v1/published_routes`, `/rest/v1/active_journey_snapshots`, `/functions/v1/session-intake`.
   - Kiểm tra PWA/Offline trên Mobile + Fast/Slow 3G + CPU 4× slowdown.
2. **Cloud (Vercel + Supabase Shared Backend — chỉ Non-destructive):**
   - **Cấm** seed, remote reset, dữ liệu giả và stress test phá hủy trên Shared Backend.
   - Chỉ đo read-only: Lighthouse / PageSpeed Insights trên URL Vercel thật, synthetic read-only latency (`published_routes`, `/health/readyz`), và xác nhận End-to-End Observability (`X-Request-Id` từ trình duyệt vào Supabase Logs, Sentry stack trace đã lọc `/admin/*`).
