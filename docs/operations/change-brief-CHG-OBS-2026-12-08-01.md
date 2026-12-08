# Change Brief CHG-OBS-2026-12-08-01 — Chuẩn hóa Observability & Kiểm định Hiệu năng

| Trường | Nội dung |
|---|---|
| Change ID | CHG-OBS-2026-12-08-01 |
| Trạng thái | **APPROVED** (2026-12-08 — theo chỉ đạo thực hiện kế hoạch `docs/architecture/performance-observability-plan.md`) |
| Người đề xuất | Chủ dự án / Nhóm phát triển |
| Loại thay đổi (runbook §4) | C6 — Runtime/Observability & Operational Documentation; **không đổi business behavior, canonical contracts (`M01`, `M02`, `M03`), database schema hoặc RLS** |
| Tài liệu kế hoạch | [performance-observability-plan.md](../architecture/performance-observability-plan.md) |
| Chuẩn tham chiếu | *DBIZ3 — Monitoring and Logging Standards* (10/10 tiêu chí tối thiểu) |

## 1. Phạm vi thay đổi (In-Scope)

1. **Change Brief & Architecture Docs**:
   - Thêm [observability-slo.md](../architecture/observability-slo.md) (SLI/SLO, Error Budget 30 ngày, Log Retention, chuẩn metric RED/USE & chống high cardinality).
   - Cập nhật liên kết và biến cấu hình tùy chọn trong [environment.md](../architecture/environment.md), [tech-stack.md](../architecture/tech-stack.md), [architecture/README.md](../architecture/README.md), [docs/README.md](../README.md).
2. **Backend Edge Functions (`supabase/functions/`)**:
   - `_shared/logger.ts`: JSON Lines logger chuẩn UTC `Z`, thang `FATAL/ERROR/WARN/INFO/DEBUG`, luôn lọc secret/PII, chuẩn hóa `error: { type, message, stack }`.
   - `_shared/telemetry.ts`: bộ đếm/histogram RED chuẩn Prometheus (`http_requests_total`, `http_request_duration_seconds`, label `route` low-cardinality), OTLP HTTP push (khi cấu hình `OTEL_EXPORTER_OTLP_ENDPOINT`), và báo lỗi kèm stack trace về Sentry (khi cấu hình `SENTRY_DSN`).
   - `_shared/cors.ts`: cho phép và expose `x-request-id`, `traceparent`.
   - Thay thế toàn bộ 6 lệnh `console.error` tự do trong `admin-accounts`, `session-intake`, `translate` bằng `logger`, bổ sung Always-log (`401`, `403`, `400/413/422`, `500/502`, thiếu env).
   - Thêm Edge Function `health` (`/livez`, `/readyz`) trả đúng `200 OK` / `503 Service Unavailable`, đăng ký `[functions.health]` (`verify_jwt = false`) trong `supabase/config.toml`.
3. **Frontend (`src/`)**:
   - Thêm `@sentry/react` (nạp lazy ở build Production qua `VITE_SENTRY_DSN`), `beforeSend` tái sử dụng logic lọc `/admin/*` và `/q/[id]` từ `redactEvent.ts`.
   - Gắn `X-Request-Id` và W3C `traceparent` trên các request từ `createSupabaseClient()` tới Supabase/Edge Functions.
   - Làm sạch 4 lệnh `console.error` trong M03 (`errors.ts`, `authService.ts`, `session.ts`, `RouteErrorPage.tsx`), không in object lỗi thô hoặc token/PII.
4. **Operations Configs (`docs/operations/`)**:
   - `grafana-golden-signals.json`: Dashboard 3 tầng (OK? / What changed? / Why?) với `p50/p95/p99`, RED, USE, SLO error budget và mốc deploy.
   - `alert-rules.yml`: 3 symptom alerts (`HighErrorRate5xx`, `HighLatencyP95`, `ReadinessProbeFailed`) kèm `for:`, `severity` (`page`/`ticket`) và `runbook_url`.
   - `runbooks.md`: Quy trình xử lý sự cố cho từng cảnh báo.

## 2. Explicit Non-Goals

- Không sửa `docs/spec/spec-M01.md`, `spec-M02.md`, `spec-M03.md`, `spec-AI_integration.md`, `spec-Mascot.md`.
- Không thay đổi database schema, migrations, RPC hoặc RLS policies.
- Không dựng thêm server Node trung gian; giữ nguyên mô hình Serverless BaaS (Vercel + Supabase).
- Không deploy, seed, reset hay chạy stress test phá hủy lên Shared Backend cloud (`AGENTS.md` §2).
