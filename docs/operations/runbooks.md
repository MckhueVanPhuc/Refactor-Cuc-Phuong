# Operational Runbooks — Cúc Phương Quest

Tài liệu hướng dẫn xử lý sự cố cho 3 cảnh báo theo triệu chứng trong [alert-rules.yml](alert-rules.yml) và quy trình truy vết theo `X-Request-Id` / `traceparent`.

---

## Truy vết nhanh một sự cố bằng Correlation ID

1. Lấy giá trị header `x-request-id` (hoặc `traceparent`) từ phản hồi HTTP lỗi trên trình duyệt (DevTools Network) hoặc từ sự kiện trên **Sentry** (`tags.request_id` / `tags.trace_id`).
2. Tra cứu trong **Supabase Edge Function Logs / Loki** theo filter `request_id="<id>"` (hoặc `trace_id="<trace_id>"`) để xem toàn bộ dòng JSON log UTC của request đó.
3. Đối chiếu mốc thời gian với **Deploy markers** trên dashboard [Golden Signals](grafana-golden-signals.json) để biết sự cố có xuất hiện ngay sau một bản phát hành mới hay không.

---

## HighErrorRate5xx

- **Mức độ (`severity`):** `page` (ảnh hưởng trực tiếp người dùng hiện tại, xử lý ngay)
- **Điều kiện kích hoạt:** Tỷ lệ phản hồi `5xx` trên API / Edge Functions `> 2%` liên tục trong `10m`.

### Các bước xử lý

1. **Kiểm tra ngay trạng thái triển khai gần nhất:**
   - Mở dashboard [Golden Signals](grafana-golden-signals.json) và xem vạch **Deploy** gần nhất ở tầng *What changed?*.
   - Nếu lỗi bắt đầu ngay sau khi deploy frontend lên Vercel: thực hiện **Vercel Instant Rollback** về deployment ổn định trước đó.
2. **Khoanh vùng theo route và `request_id`:**
   - Xem biểu đồ *Traffic and Errors by Route* để xác định route đang lỗi (`/session-intake`, `/translate`, `/admin-accounts`, `/published_routes`).
   - Mở **Logs** và **Sentry** lọc theo `route` và `status >= 500` để đọc `error.type`, `error.message`, `stack` và `request_id`.
3. **Kiểm tra phụ thuộc bên ngoài & hạ tầng:**
   - Kiểm tra [Supabase Status](https://status.supabase.com/) và trạng thái Shared Backend project.
   - Nếu lỗi tập trung ở `/translate` (`502`): kiểm tra `GEMINI_API_KEY` trong Supabase Edge Secrets và hạn mức Google Gemini API.
   - Nếu lỗi tập trung ở `/admin-accounts` (`502`): kiểm tra cấu hình SMTP Gmail trong Supabase Auth settings.
4. **Đóng sự cố & bảo vệ Error Budget:**
   - Xác nhận tỷ lệ `5xx` trở về `< 0.5%` và `/health/readyz` trả `200 OK`.
   - Cập nhật mức tiêu thụ Error Budget trong kỳ 30 ngày theo [observability-slo.md](../architecture/observability-slo.md).

---

## HighLatencyP95

- **Mức độ (`severity`):** `ticket` (xử lý trong giờ làm việc trừ khi kéo theo `5xx`)
- **Điều kiện kích hoạt:** Độ trễ `p95` của `/published_routes`, `/active_journey_snapshots` hoặc `/session-intake` `> 1.0 s` liên tục trong `15m`.

### Các bước xử lý

1. **Kiểm tra USE Metrics (tầng *Why?* trên dashboard):**
   - Xem `DB Pool Connections in Use` (`db_pool_connections_in_use`), `CPU Utilization`, và `Memory` (`process_resident_memory_bytes`).
   - Nếu DB pool tiệm cận trần: kiểm tra các query chậm trên Supabase Postgres (`pg_stat_statements` — chỉ đọc, không chạy lệnh phá hủy).
2. **Kiểm tra độ trễ từng chặng:**
   - So sánh *Slowest traces* (OTLP) giữa Edge Function / PostgREST và Postgres.
   - Kiểm tra xem lưu lượng tăng đột biến đến từ đâu (traffic spike, sync hàng loạt từ thiết bị mất mạng lâu ngày quay lại online).
3. **Kiểm tra vùng CDN & Cache Vercel:**
   - Xác nhận header `Cache-Control` của [vercel.json](../../vercel.json) đang hoạt động đúng (`immutable` cho `/assets/*`, `no-cache` cho SPA shell).

---

## ReadinessProbeFailed

- **Mức độ (`severity`):** `page` (nguy cơ gián đoạn toàn bộ luồng đọc/ghi)
- **Điều kiện kích hoạt:** `/functions/v1/health/readyz` trả trạng thái khác `200` liên tục trong `3m`.

### Các bước xử lý

1. **Phân biệt tiến trình sống hay mất kết nối phụ thuộc:**
   - Gọi `GET /functions/v1/health/livez` → nếu trả `200 {"status":"pass"}`, runtime Edge vẫn sống nhưng kết nối DB hoặc config bị lỗi.
   - Đọc trường `checks` trong response `503` của `/readyz` (`{"checks":{"database":"unavailable"|"timeout"}}` hoặc `{"checks":{"config":"missing"}}`).
2. **Xử lý theo nguyên nhân:**
   - Nếu `checks.config == "missing"`: kiểm tra lại `SUPABASE_URL` và `SUPABASE_PUBLISHABLE_KEY` / Edge secrets trên Supabase Dashboard (không in giá trị secret ra log).
   - Nếu `checks.database == "unavailable"` hoặc `"timeout"`: kiểm tra Postgres health, connection pool và trạng thái bảo trì của Single Supabase Cloud Project.
3. **Xác nhận hồi phục:**
   - Gọi lại `GET /functions/v1/health/readyz` và xác nhận HTTP `200 OK` kèm `{"status":"pass"}` và header `X-Request-Id`.
