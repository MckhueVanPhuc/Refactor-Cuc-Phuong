# Environment Configuration — Cúc Phương Quest

## 1. Purpose

Tài liệu này là nguồn canonical cho environment strategy và configuration policy của MVP Cúc Phương Quest. Technology choices nằm tại [Tech Stack](tech-stack.md); runtime topology nằm tại [System Configuration / Runtime Architecture](system-configuration.md).

Kiến trúc sử dụng một **Single Cloud Application Environment** gồm đúng một **Single Vercel Project** phục vụ website/PWA và một **Single Supabase Cloud Project** làm **Shared Backend** cho **M01 / M02 / M03 — Logical Modules**. **Local Development Workstation** chỉ phục vụ development/testing và không phải hosted application environment.

Repository đã mở phạm vi code nhưng chưa có implementation; các technology và workflow dưới đây là quyết định kiến trúc, không phải implementation evidence. Không ghi secret, password, token, credential hoặc key value thật trong tài liệu.

## 2. Environment Strategy

| Context | Purpose | Frontend | Backend/Data |
|---|---|---|---|
| **Local Development Workstation** | Development, unit/contract tests và các kiểm tra cô lập | Local dev server hoặc local optimized build khi implementation tồn tại | Mock, local database hoặc local Supabase-compatible runtime khi được thiết lập |
| **Single Cloud Application Environment** | Runtime duy nhất phục vụ visitor và M03 administration | Một website/PWA trong **Single Vercel Project** | **Single Supabase Cloud Project** chứa PostgreSQL, Auth, RLS, Storage, Edge Functions, PostgreSQL RPC/database functions và Data API |

Vercel có thể lưu nhiều build, deployment record và generated URL trong cùng project. Các artifact vận hành đó không tạo thêm application environment hoặc backend.

## 3. Environment Topology

```mermaid
flowchart LR
    local["Local Development Workstation<br/>development + isolated testing"]

    subgraph cloud["Single Cloud Application Environment"]
        vercel["Single Vercel Project<br/>one website / PWA"]
        browser["Deployed-origin browser storage<br/>Cache Storage + IndexedDB"]
        supabase["Single Supabase Cloud Project<br/>Shared Backend for M01 / M02 / M03"]

        vercel <--> supabase
        vercel <--> browser
    end

    local -. "reviewed application release" .-> vercel
    local -. "validated backend release" .-> supabase
```

Browser data bị scope theo origin và device. Build/deployment record không thay đổi canonical environment topology và không làm browser state tự động được chia sẻ giữa các origin.

## 4. Configuration Variables

| Variable | Consumer | Classification | Rule |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | Public configuration | Trỏ tới Single Supabase Cloud Project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | Public client credential/configuration | Publishable key của cùng project; RLS và server-side authorization vẫn bắt buộc |
| `APP_BACKEND_SECRET_KEY` | Edge Functions/server-side runtime only | Secret | Chỉ tồn tại trong server-side secret store; không có prefix `VITE_` |
| `VITE_APP_VERSION` | Frontend | Public, build-generated | Nhận diện build/release; không dùng làm environment selector |
| `QR_PUBLIC_BASE_URL` | Frontend (M02 link page and in-app scanner) and M03 printable QR images | Public, build-time configuration | Domain HTTPS cố định của Single Vercel Project; mã QR in ra là `{QR_PUBLIC_BASE_URL}/q/{qrIdentifier}` (Spec M03 BR-M03-B04). MVP dùng địa chỉ Production do Vercel cấp trên `vercel.app` (CHG-M03-2026-11-05-01); khi tem còn dán thì không xóa project, không chuyển project sang tài khoản khác nếu chưa kiểm tra địa chỉ vẫn giữ nguyên. Không đổi khi tem đã được dán; nếu buộc đổi địa chỉ thì link cũ phải tiếp tục chuyển hướng. Tên biến cụ thể trong build (ví dụ có prefix `VITE_`) thuộc implementation. |
| `SUPABASE_URL` | Edge runtime | Platform configuration | URL của Supabase project đang chạy function |
| `GEMINI_API_KEY` | Edge Function dịch only (spec-AI_integration BR-AI-08) | Secret | Chỉ trong secret của Edge runtime (local: secret local của stack Supabase; cloud: Supabase Edge secret settings, theo CHG-M03-2026-11-05-01). Không có prefix `VITE_`, không trong repo, `.env` được commit, response hay log. Thiếu biến thì function trả tín hiệu lỗi và editor báo MSG-AI-FAILED. |
| `VITE_FEATURE_MASCOT` | Frontend | Public, build-time configuration | Công tắc phát hành mascot Mila (spec-Mascot OD-MAS-15): bật thì Mila hiện theo spec, tắt thì không có phần tử mascot nào và không tải chunk mascot. Không phải lựa chọn của du khách; bật ở Production sau khi pilot đạt và có ảnh production. Giá trị cụ thể chốt trong plan của gói 005 |
| `VITE_SENTRY_DSN` | Frontend (build Production, tùy chọn) | Public client configuration | DSN Sentry công khai cho Error Tracker trình duyệt (`@sentry/react`). Không phải secret; khi trống thì tắt báo lỗi từ trình duyệt |
| `SENTRY_DSN` | Edge runtime (tùy chọn) | Server configuration / secret store | DSN Sentry dùng trong `supabase/functions/_shared/telemetry.ts` để gửi exception kèm `request_id`/`trace_id` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Edge runtime (tùy chọn) | Server configuration | Endpoint OTLP/HTTP Collector để đẩy trace/metric; giữ tùy chọn để tránh vendor lock-in |
| `LOG_LEVEL` / `APP_ENV` | Edge runtime (tùy chọn) | Server configuration | Mức log (`INFO` mặc định ở Production) và tên môi trường trong structured JSON log |

**Ánh xạ thuật ngữ trong spec:** "Production" trong Spec M03 BR-M03-B04/B05 là **Single Cloud Application Environment**; "non-Production" là **Local Development Workstation**. Mã QR tạo trên máy local mang dấu "BẢN THỬ — KHÔNG DÁN RA THỰC ĐỊA" và không bao giờ được dán ra thực địa. Khi build, frontend chỉ coi là Production khi biến nền tảng `VERCEL_ENV` bằng `production`; mọi build khác (local, preview) luôn mang dấu bản thử. Nút Quét trong app chỉ nhận link có base đúng `QR_PUBLIC_BASE_URL` của môi trường đang chạy (Spec M02 BR-M02-023).

**Cấp tài khoản Reviewer đầu tiên:** không có ngoại lệ theo môi trường; Single Cloud Application Environment áp dụng quy tắc chuẩn của Spec M03 BR-M03-K04.

`VITE_*` được đưa vào browser bundle nên chỉ chứa public configuration. Không hard-code project URL, key, bucket name hoặc privileged credential trong business logic.

## 5. Configuration Sources and Placement

| Configuration class | Local Development Workstation | Single Cloud Application Environment | Repository rule |
|---|---|---|---|
| Frontend public variables | Ignored local file hoặc test injection | Vercel project settings của active website | Chỉ commit placeholder names/default-safe values |
| Server secrets | Fake/test-only value trong isolated runtime | Supabase Edge secret settings | Không commit hoặc log secret value |
| Supabase configuration | Local test configuration | Settings của single linked Supabase project | Configuration-as-code phải được review khi artifact được tạo |
| Database migrations | Replay trên clean local/ephemeral database | Apply vào single linked Supabase project sau approval | Không sửa migration history đã apply |
| Test data | Synthetic, deterministic và disposable | Chỉ non-destructive smoke-test data được kiểm soát | Không remote reset hoặc seed Shared Backend |
| Vercel configuration | Local build/dev configuration | Settings của Single Vercel Project và active HTTPS origin | Generated deployment không tạo environment riêng |
| Auth email (SMTP) | Mailpit của stack local | Auth settings của single linked Supabase project; SMTP qua tài khoản Gmail riêng của dự án (CHG-M03-2026-11-05-01) | Không commit hoặc log mật khẩu ứng dụng |

Auth redirect/callback URL sử dụng active HTTPS website origin. Local callback chỉ phục vụ local development và không thay thế release verification trên website đã deploy.

## 6. Environment-specific Behavior

| Concern | Local Development Workstation | Single Cloud Application Environment |
|---|---|---|
| Frontend | Local dev server hoặc local optimized build | Một website/PWA từ Single Vercel Project |
| Backend | Mock/local isolated runtime | Single Supabase Cloud Project |
| Data | Synthetic và disposable | Shared application data; không được coi là disposable |
| Auth/RLS/Storage/Edge | Test local khi harness hỗ trợ | Chỉ non-destructive acceptance/smoke checks |
| Browser storage | Origin-local và disposable theo test plan | Origin/device-local; có thể mất do browser eviction/clearing |
| M03 | Test UI/contract locally | Online-only với Shared Backend |
| Nút dịch M03 (AI Integration) | `dev:fake` dùng adapter dịch giả, không gọi Gemini; stack local gọi Gemini thật bằng key trong secret local | Gọi Gemini qua Edge Function dịch của Shared Backend |
| Reports | Fixture/local assertions | Chỉ phản ánh `SessionRecord` đã ingest thành công |
| Vercel Web Analytics, Speed Insights | Không nạp | Chỉ build Production nạp; không gửi `/admin/*`, gộp `/q/{qrIdentifier}` thành `/q/[id]`, bỏ query và hash (CHG-M03-2026-11-05-01 §6) |
| Error Tracker (Sentry) & Structured Logs | Không gửi Sentry khi thiếu `VITE_SENTRY_DSN` | Chỉ build Production nạp `@sentry/react` lazy; xóa query/hash trên `/admin/*`, gộp `/q/[id]`; chính sách SLI/SLO & Log Retention xem [Observability & SLO](observability-slo.md) |
| Timezone | `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh` |

Environment không được override business behavior, canonical contract, report timezone hoặc module ownership.

## 7. Public and Secret Configuration Boundary

| Boundary | Allowed | Not allowed |
|---|---|---|
| Frontend/browser | Supabase URL, publishable key, app version, report timezone | Secret/service-role key, privileged database credential, private token |
| Server-side Supabase runtime | Secrets cần cho Edge Functions và privileged platform operations | Trả secret qua response hoặc ghi secret vào log |
| Repository | Variable names, placeholder-only examples, non-sensitive defaults | Real `.env` values, passwords, tokens hoặc API keys |
| Documentation | Variable purpose, owner, classification và placement | Secret values hoặc copied platform credentials |

## 8. Runtime Configuration Rules

- M01, M02 và M03 dùng chung một frontend application, một Vercel Project và một Supabase Cloud Project nhưng giữ nguyên logical ownership.
- `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` của website cùng trỏ tới Shared Backend.
- M03 dùng Supabase Auth của cùng project chứa PostgreSQL business data. M01/M02 đọc public projections và gửi contract được phép vào chính backend đó.
- Frontend chỉ nhận public configuration; privileged secrets chỉ thuộc server-side runtime.
- Generated deployment URL không tạo backend hoặc acceptance environment riêng.
- M03 remains online-only; environment strategy không tạo offline admin draft synchronization.
- Report timezone là shared constant `Asia/Ho_Chi_Minh`.
- Build version, browser-storage schema version và `contentVersion` giữ semantics riêng.
- Remote reset, destructive seed và destructive Auth/RLS/Storage tests bị cấm trên Shared Backend.

## 9. Environment Non-goals

| Excluded capability | Decision |
|---|---|
| Additional hosted application environment | Không thuộc kiến trúc đã duyệt |
| Additional Supabase/Vercel project cho test isolation | Test isolation phải thực hiện local |
| Shared visitor state across devices/origins | Ngoài MVP; browser data vẫn origin/device-local |
| Offline M03 administration | Ngoài MVP; M03 là online-only |

## 10. Configuration Activation

1. Link application tooling tới đúng Single Supabase Cloud Project.
2. Cấu hình Single Vercel Project với `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` của Shared Backend.
3. Cấu hình active HTTPS origin và approved Auth callback/recovery URLs.
4. Giữ privileged secrets trong Supabase server-side settings.
5. Xác minh public reads, M03 Auth/authorization, Storage, terminal intake và report access bằng non-destructive checks.

## 11. Development, Testing and Deployment Workflow

### Local development and contract testing

- Chạy lint/typecheck, unit tests, contract validation và local persistence tests trên Local Development Workstation khi implementation tồn tại.
- Dùng synthetic fixtures; không sao chép operational data, Auth identities hoặc secrets vào test data.
- Test PWA/offline bằng local optimized build và secure-context/device strategy phù hợp.
- Kiểm tra Published Route, `JourneySnapshot`, `LanguagePreference`, `SelectedRouteContext v3`, ready `OfflinePackage`, `LiveQrLookupResult`/`LiveStationContent` và `SessionSyncRecord` theo canonical spec hiện hành.

### Backend integration testing

- Database/RPC assertions chạy trong transaction rollback hoặc trên clean local/ephemeral database.
- Full Auth, RLS, Storage và Edge Function integration cần isolated local runtime. Có thể dùng Supabase CLI local stack cho full-platform local testing khi implementation được tạo.
- Coverage không thể chạy an toàn trong local isolation phải ghi `NOT RUN`; không chuyển destructive test sang Shared Backend.

### Schema and backend release

- Mỗi schema change được lưu thành reviewed migration và replay từ đầu trên clean local database.
- Supabase CLI chỉ link tới Single Supabase Cloud Project; operator kiểm tra project ref trước mọi remote command.
- Review migration list, dry-run khi CLI version hỗ trợ, kiểm tra backup/recovery readiness rồi mới apply.
- MVP dùng gói Supabase Free, không có backup tự động: trước mỗi lần apply, operator dump đủ roles, schema và data, lưu ngoài repo; bản dump không gồm file Storage nên bản gốc ảnh và media được giữ riêng (CHG-M03-2026-11-05-01 §9).
- Seed và destructive test-data load vào Shared Backend bị cấm.
- Migration đã apply không được rewrite; dùng corrective/forward migration.

### Application deployment and verification

- Build/release reviewed artifact lên Single Vercel Project.
- Trước release, xác nhận build và database schema tương thích với nhau.
- Sau release, chạy non-destructive smoke checks trên active website cho public reads, M03 login/authorization, media access, offline path và terminal sync. Không tạo dữ liệu giả trên Shared Backend: phần kiểm tra cần dữ liệu chạy trên nội dung thật do quản trị viên nhập; phiên thử được giữ trong báo cáo vì MVP không có hard delete (CHG-M03-2026-11-05-01).
- Application rollback không rollback Supabase schema/data/config; database recovery dùng backup/restore hoặc forward-fix đã được phê duyệt.

## 12. Operational Risks and Controls

| Risk | Control |
|---|---|
| Test data ảnh hưởng shared application data/report | Local-first testing; cloud smoke checks phải non-destructive và có owner |
| Auth/RLS/Storage/Edge test cần isolation | Dùng isolated local runtime; nếu không có thì ghi `NOT RUN` |
| Schema change ảnh hưởng active application | Clean replay, review, backup verification và forward-fix plan |
| Accidental destructive operation | Target confirmation, least privilege và cấm remote reset/seed |
| Frontend deployment failure | Retain deployment history, smoke-test và rollback application build |
| Shared Backend outage | Monitoring, incident response và recovery procedure |
| Data/media recovery failure | Xác minh backup retention và thực hành restore định kỳ; MVP gói Free chấp nhận không thực hành restore định kỳ (CHG-M03-2026-11-05-01 §9) |

## 13. Official References

- [Supabase CLI local development](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Supabase database migrations](https://supabase.com/docs/guides/local-development/database-migrations)
- [Supabase database testing](https://supabase.com/docs/guides/database/testing)
- [Vercel Git deployments](https://vercel.com/docs/git)
- [Vercel deployments](https://vercel.com/docs/deployments)
- [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
