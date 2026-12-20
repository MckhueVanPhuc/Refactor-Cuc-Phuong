# Ma trận Truy vết Toàn trình (End-to-End Traceability Matrix) — Cúc Phương Quest

| Thuộc tính | Giá trị |
|---|---|
| **Dự án** | Cúc Phương Quest (`Refactor-Cuc-Phuong`) |
| **Cập nhật** | 20/12/2026 (`main @ 33e2def`) |
| **Chuỗi truy vết chuẩn** | `Canonical Spec` → `Function List` → `Screens` → `Data & DAC` → `Spec-Kit (spec / plan / tasks)` → `Code & SQL` → `Tests` |

Tài liệu này cung cấp bản đồ truy vết một-điểm-đến cho toàn bộ các module nghiệp vụ và năng lực dùng chung của hệ thống, giúp đối chiếu nhanh bất kỳ tính năng nào từ đặc tả gốc tới kế hoạch, danh sách task, mã nguồn và bộ kiểm thử.

---

## 1. Truy vết cấp Module & Năng lực hệ thống

| Module / Năng lực | Đặc tả gốc (Source of Truth) | Function IDs | Màn hình (Screen Specs) | Dữ liệu & DAC | Gói Spec-Kit (`spec` · `plan` · `tasks`) | Mã nguồn chính (`src/` & `supabase/`) | Kiểm thử tự động & Thủ công |
|---|---|---|---|---|---|---|---|
| **M01 — Route Planning & Preparation** | [spec-M01.md](spec/spec-M01.md) **v3.8** (`FR-M01-001..017`, `BR-M01-001..019`, `SC-M01-001..013`) | [FN-M01-001..007](function%20list/function-list-M01.md) | `SCR-M01-001..004` ([list](../screens/screen%20list/screen-list-M01.md), [specs](../screens/screen-spec/M01/)) | `ENT-DATA-001..003, 005` · `DAC-M01-001..018` | [001-m01](../specs/001-m01-route-planning-preparation/) (`106/106` tasks) + briefs [007](../specs/007-recommend-filters/)–[014](../specs/014-perf-images/) | `src/modules/m01/**`, `src/shared/db/visitorDb.ts`, `src/shared/contracts/` | Vitest `src/modules/m01/**/*.test.*`, E2E `e2e/m01/*.spec.ts`, Manual `TC-M01-01..11` |
| **M02 — Field Quest Experience** | [spec-M02.md](spec/spec-M02.md) **v3.8** (`FR-M02-001..026`, `BR-M02-001..028`, `SC-M02-001..021`) | [FN-M02-001..008](function%20list/function-list-M02.md) | `SCR-M02-001..004` (+ tab `005`) ([list](../screens/screen%20list/screen-list-M02.md), [specs](../screens/screen-spec/M02/)) | `ENT-DATA-006..008` · `DAC-M02-001..011` | [002-m02](../specs/002-m02-field-quest-experience/) (`106/106` tasks) | `src/modules/m02/**` | Vitest `src/modules/m02/**/*.test.*`, E2E `e2e/m02/*.spec.ts`, Manual `TC-M02-01..14` |
| **M03 — Operations & Content Administration** | [spec-M03.md](spec/spec-M03.md) **v3.9** (`FR-M03-001..018`, `BR-M03-*`, `SC-M03-*`) | [FN-M03-001..011](function%20list/function-list-M03.md) | `SCR-M03-000..009` ([list](../screens/screen%20list/screen-list-M03.md), [specs](../screens/screen-spec/M03/)) | `ENT-DATA-009..017` · `DAC-M03-001..089` · [Physical Schema](../data/06-physical-schema.md) | [003-m03](../specs/003-m03-operations-content-administration/) (`209/210` tasks) | `src/modules/m03/**`, `supabase/migrations/` (16 files), `supabase/functions/{admin-accounts,session-intake}` | Vitest + Contract, pgTAP `supabase/tests/*.sql` (15 files, 676 tests), E2E `e2e/m03/*.spec.ts`, Manual `TC-M03-01..13` |
| **AI Integration (Dịch VI → EN cho M03)** | [spec-AI_integration.md](spec/spec-AI_integration.md) **v1.0** (`FR-AI-001..004`, `BR-AI-01..12`, `SC-AI-001..006`) | [FN-AI-001..002](function%20list/function-list-AI.md) | Nhúng trên `SCR-M03-002, 003, 008` | Không tạo entity mới (`BR-AI-12`) | [004-ai-translation](../specs/004-ai-translation/) (`34/34` tasks) | `src/modules/m03/translation/**`, `supabase/functions/translate/` | Vitest + Deno test (`12/12`), E2E `e2e/m03/translate.spec.ts` (`11/11`), Manual `TC-AI-01..03` |
| **Mascot Mila (Đồng hành M01/M02)** | [spec-Mascot.md](spec/spec-Mascot.md) **v1.11** (`FR-MAS-*`, `BR-MAS-01..24`) + [bộ thiết kế](mascot/README.md) | [FN-MAS-001..005](function%20list/function-list-Mascot.md) | Slot cố định trên `SCR-M01-001..004`, `SCR-M02-001..004` | Chỉ cờ hiển thị cục bộ, 0 entity nghiệp vụ mới | [005-visitor-mascot](../specs/005-visitor-mascot/) (`142/142` tasks, 10 change briefs) | `src/shared/mascot/**`, `src/app/mascot/**`, `assets/mascot/web/` (48 WebP) | Vitest `machine.test.ts` / `rules.test.ts`, E2E `e2e/m01/mascot-*`, `e2e/m02/mascot-*`, Manual `TC-MAS-01..06` |
| **Motion & Âm thanh du khách** | [design-system.md](design/design-system.md) §4.3.1, `spec-Mascot` `BR-MAS-21`, `spec-M01` `FR-M01-016..017`, `spec-M02` `BR-M02-027..028` | Kế thừa `M01` / `M02` / `Mascot` | `SCR-M01-001..004`, `SCR-M02-001..005` | `localStorage` tùy chọn máy (`cpq.motion`, `cpq.music`) | [006-visitor-motion](../specs/006-visitor-motion/) (`58/59` tasks), [011](../specs/011-background-music/), [012](../specs/012-sound-and-button-motion/) | `src/shared/motion/**`, `src/shared/music/**`, `assets/audio/` | Vitest `src/shared/motion/*`, `src/shared/music/*`, E2E `motion-*.spec.ts`, Manual `TC-M01-11`, `TC-MAS-07` |
| **Park Map — Bản đồ VQG Cúc Phương** | [spec-Map.md](spec/spec-Map.md) **v1.6** (`FR-MAP-001..013`, `BR-MAP-01..05`, `SC-MAP-001..006`, `OD-MAP-01..27`) | [FN-MAP-001..004](function%20list/function-list-Map.md) | Bong bóng nổi & overlay toàn màn trên M01/M02 | Read-only `PlaySession` & `CheckpointVisit`; 0 ghi dữ liệu (`BR-MAP-01`) | [015-park-map](../specs/015-park-map/) (`49/50` tasks, PR #121–#126) | `src/shared/map/**`, `src/app/map/**`, `assets/map/` (`cuc-phuong.pmtiles`, glyphs, `style.json`) | Vitest (`noDataEffect`, `MapBubble`, `MapOverlay`, `useGpsWatch`, `ParkMapHost`), E2E `e2e/park-map.spec.ts` (`12/12`), Manual `TC-MAP-01..08` |
| **Observability, Hiệu năng & Cloud** | [environment.md](architecture/environment.md), [observability-slo.md](architecture/observability-slo.md) | Vận hành nền | Không thêm màn hình sản phẩm | JSON logs, RED/USE metrics, OTLP traces | `003` Phase 16 ([cloud-runbook](../specs/003-m03-operations-content-administration/cloud-runbook.md)), [CHG-OBS](operations/change-brief-CHG-OBS-2026-12-08-01.md), [014](../specs/014-perf-images/) | `vercel.json`, `src/shared/observability/`, `supabase/functions/health/`, `docs/operations/` | Deno `health` tests, Load test 50 VU, PSI Lighthouse (`95–98` / `100`), Manual `TC-OPS-01..04` |

---

## 2. Truy vết các Hợp đồng Xuyên Module (Canonical Cross-Module Contracts)

| Producer → Consumer | Tên Contract chuẩn | Định nghĩa trong Spec | Schema & Kiểu trong Code | Lưu trữ / View Vật lý | Bộ kiểm thử bảo vệ Contract |
|---|---|---|---|---|---|
| **M03 → M01** | `Published Route` | `spec-M03` §5.1, `spec-M01` §5.3 | `src/shared/contracts/publishedRoute.ts` | View `api.published_routes` (`m03_04b_public_views.sql`, `rec_01_...sql`) | `publishedRoute.test.ts`, `m03_us3_publish.test.sql`, `m01-local-stack` |
| **M03 → M01** | `JourneySnapshot` | `spec-M03` §6.5, `spec-M01` §5.3 | `src/shared/contracts/journeySnapshot.ts`, `journeyManifest.ts` | Table `app.journey_snapshots` + View `api.active_journey_snapshots` | `journeySnapshot.test.ts`, `m03_us3_publish.test.sql` |
| **M01 → M02** | `LanguagePreference`, `SelectedRouteContext v3`, `OfflinePackage` (`SAN_SANG`) | `spec-M01` §5.3 / §6, `spec-M02` §5.1 | `src/modules/m01/index.ts`, `src/modules/m02/m01Port.ts` | IndexedDB `cuc-phuong-quest` (`languagePreference`, `selectedRouteContext`, `offlinePackages`, `offlineResources`, `imageBytes`) | `visitorDb.test.ts`, `e2e/m02/session-start.spec.ts`, `integration.local.spec.ts` |
| **M03 → M02** | `LiveQrLookupResult` (`LiveStationContent`) | `spec-M03` §5.2 (`BR-M03-I02`), `spec-M02` §5.1 | `src/shared/contracts/liveQrLookup.ts` | RPC `api.lookup_qr` (`m03_04c_lookup_qr.sql`) | `lookup.contract.ts`, `m03_us7_lookup.test.sql`, `e2e/m03/lookup.local.spec.ts` |
| **M02 → M03** | `SessionSyncRecord` *(transport)* → `SessionRecord` *(canonical entity)* | `spec-M02` §5.2, `spec-M03` §5.2 / §6.8 | `src/shared/contracts/sessionSyncRecord.ts` | Edge `session-intake` → RPC `api.ingest_session` → `app.session_records` | `m03_us9_ingest_reports.test.sql`, `e2e/m03/intake.local.spec.ts`, `e2e/m02/sync.spec.ts` |
| **AI → M03 Editors** | `TranslationRequest` / `TranslationResult` | `spec-AI_integration` §5.2 | `src/modules/m03/translation/` | Edge Function `supabase/functions/translate/` | `supabase/functions/translate/index.test.ts`, `e2e/m03/translate.spec.ts` |

---

## 3. Truy vết Mô hình Dữ liệu tới Hiện thực Vật lý (16 Canonical Entities)

| Entity ID | Tên Entity | Chủ sở hữu | Nơi lưu trữ vật lý | Tham chiếu kiểm chứng |
|---|---|---|---|---|
| `ENT-DATA-001` | `LanguagePreference` | M01 | IndexedDB store `languagePreference` | `DAC-M01-001`, `visitorDb.test.ts` |
| `ENT-DATA-002` | `SelectedRouteContext` (v3) | M01 | IndexedDB store `selectedRouteContext` | `DAC-M01-002..007`, `e2e/m01/start.spec.ts` |
| `ENT-DATA-003` | `OfflinePackage` | M01 | IndexedDB store `offlinePackages` (+ `activePackages`) | `DAC-M01-008..014`, `e2e/m01/offline-package.spec.ts` |
| *(Retired)* | *`ENT-DATA-004 CheckpointContent`* | *Đã nghỉ ở V2* | *Thay bằng `ENT-DATA-017 Revision` (không tái sử dụng ID)* | [01-entity-dictionary.md](../data/01-entity-dictionary.md) |
| `ENT-DATA-005` | `OfflineResource` | M01 | IndexedDB store `offlineResources` (+ `imageBytes`) | `DAC-M01-015..016`, `packageOps.test.ts` |
| `ENT-DATA-006` | `PlaySession` | M02 | IndexedDB store `playSessions` | `DAC-M02-001..005`, `e2e/m02/session-start.spec.ts` |
| `ENT-DATA-007` | `CheckpointVisit` | M02 | IndexedDB store `checkpointVisits` | `DAC-M02-006..007`, `e2e/m02/scan.spec.ts` |
| `ENT-DATA-008` | `PendingSyncItem` | M02 | IndexedDB store `pendingSyncItems` | `DAC-M02-008..010`, `e2e/m02/sync.spec.ts` |
| `ENT-DATA-009` | `Route` | M03 | Postgres table `app.routes` | `DAC-M03-001..007`, `m03_01_schema.test.sql` |
| `ENT-DATA-010` | `Checkpoint` | M03 | Postgres table `app.checkpoints` | `DAC-M03-008..013`, `m03_us2_checkpoints.test.sql` |
| `ENT-DATA-011` | `QRCode` | M03 | Postgres table `app.qr_codes` | `DAC-M03-014..018`, `m03_us2_checkpoints.test.sql` |
| `ENT-DATA-012` | `Media` | M03 | Postgres table `app.media` + Storage bucket `quest-media` | `DAC-M03-054..060`, `m03_05_storage.sql` |
| `ENT-DATA-013` | `JourneySnapshot` | M03 | Postgres table `app.journey_snapshots` (append-only) | `DAC-M03-061..067`, `m03_us3_publish.test.sql` |
| `ENT-DATA-014` | `AdminAccount` | M03 | Postgres table `app.admin_accounts` | `DAC-M03-068..071`, `m03_us1_accounts.test.sql` |
| `ENT-DATA-015` | `AuditRecord` | M03 | Postgres table `app.audit_records` (append-only) | `DAC-M03-072..075`, `m03_us8_history.test.sql` |
| `ENT-DATA-016` | `SessionRecord` | M03 | Postgres table `app.session_records` (append-only) | `DAC-M03-076..080`, `m03_us9_ingest_reports.test.sql` |
| `ENT-DATA-017` | `Revision` | M03 | Postgres table `app.revisions` | `DAC-M03-019..053`, `m03_02_triggers.test.sql`, `guide_01_exclusive.test.sql` |

Sơ đồ quan hệ trực quan: [data/03-erd.mmd](../data/03-erd.mmd) · [data/03-erd-preview.md](../data/03-erd-preview.md) · Mô hình logic đầy đủ: [data/04-data-model.md](../data/04-data-model.md) · Kịch bản nghiệm thu chi tiết: [docs/test-report.md](test-report.md) & [docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx).
