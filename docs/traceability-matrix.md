# Ma trận Truy vết Toàn trình (End-to-End Traceability Matrix) — Cúc Phương Quest

| Thuộc tính | Giá trị |
|---|---|
| **Dự án** | Cúc Phương Quest (`Refactor-Cuc-Phuong`) |
| **Cập nhật** | 22/12/2026 (`main @ 844d397`, sau merge PR `#131`) |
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
| **Mascot Mila (Đồng hành M01/M02)** | [spec-Mascot.md](spec/spec-Mascot.md) **v1.11** (bố cục 22/12) (`FR-MAS-*`, `BR-MAS-01..24`) + [bộ thiết kế](mascot/README.md) | [FN-MAS-001..005](function%20list/function-list-Mascot.md) | Slot cố định trên `SCR-M01-001..004`, `SCR-M02-001..004` | Chỉ cờ hiển thị cục bộ, 0 entity nghiệp vụ mới | [005-visitor-mascot](../specs/005-visitor-mascot/) (`142/142` tasks, 10 change briefs) | `src/shared/mascot/**`, `src/app/mascot/**`, `assets/mascot/web/` (48 WebP) | Vitest `machine.test.ts` / `rules.test.ts`, E2E `e2e/m01/mascot-*`, `e2e/m02/mascot-*`, Manual `TC-MAS-01..06` |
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

---

## 4. Ma trận Phủ Tiêu chí Chấp nhận (Success Criteria → Task → Test → Kết quả)

Mỗi tiêu chí chấp nhận `SC-*` trong 6 đặc tả gốc được truy vết tới task Spec-Kit đã cài đặt, bằng chứng kiểm thử tự động và kịch bản thủ công trong [test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx).

| Module / Năng lực | SC đang dùng | Có kiểm thử tự động | Có kịch bản thủ công | SC đã bỏ (không tái dùng ID) |
|---|---:|---:|---:|---:|
| M01 — Route Planning & Preparation | 13 | 13 | 1 | 0 |
| M02 — Field Quest Experience | 21 | 21 | 1 | 0 |
| M03 — Operations & Content Administration | 38 | 38 | 0 | 2 |
| AI Integration | 6 | 6 | 4 | 0 |
| Mascot Mila | 16 | 16 | 2 | 0 |
| Park Map | 6 | 6 | 6 | 0 |
| **Tổng** | **100** | **100 (100%)** | **14** | **2** |

**Cách đọc bảng:**

- **Task / Change Brief:** mã task trong `specs/<gói>/tasks.md` (ví dụ `001` T043). *(task tạo test)* nghĩa là task đó tạo hoặc mở rộng file test ở cột bên cạnh. Các tiêu chí thêm qua gói thay đổi gọn (`008`, `011`, `012`) dẫn về Change Brief tương ứng.
- **Bằng chứng kiểm thử:** file unit/component (Vitest), E2E (Playwright, mã kịch bản `Vnn`/`Qnn` theo `quickstart.md` của gói), pgTAP (`supabase/tests/*.sql`) hoặc Deno test. Đường dẫn rút gọn `m02/...` là `src/modules/m02/...`; tên `*.spec.ts` không kèm thư mục nằm trong `e2e/m02/`. Với M01 và M02, cột này lấy từ bảng độ phủ đã duyệt [001/br-test-coverage.md](../specs/001-m01-route-planning-preparation/checklists/br-test-coverage.md) và [002/br-test-coverage.md](../specs/002-m02-field-quest-experience/checklists/br-test-coverage.md).
- **TC thủ công:** kịch bản trong sheet `2_Kich_Ban_Test_AC` của file Excel có trích dẫn trực tiếp tiêu chí này. Các kịch bản còn lại truy vết qua `FR-*`/`BR-*` (xem cột *Truy vết Spec / AC / BR* trong Excel).
- **Kết quả:** `PASS` = các bộ test ở cột bằng chứng đều xanh trong lần chạy CI [`51097959324`](https://github.com/MckhueVanPhuc/Refactor-Cuc-Phuong/actions/runs/51097959324) trên `main @ 844d397` (job `verify`, `e2e`, `local-stack` — gồm pgTAP và E2E trên stack Supabase thật); Deno test của Edge Function theo [test-report.md](test-report.md) §2.2 (`41/41`).

### 4.1 M01 — Route Planning & Preparation ([spec-M01.md](spec/spec-M01.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-M01-001` | Every selectable route is active and backed by a published snapshot. | `001` T043, T098 | `src/modules/m01/catalog/selectableRoutes.test.ts`; `src/shared/contracts/publication.consumer.test.ts`; `e2e/m01/catalog.spec.ts` (V4) | — | PASS |
| `SC-M01-002` | Every recommendation result carries, in every group with a chosen value, at least one chosen value; with nothing … | `001` T088 | `src/modules/m01/recommendation/recommend.test.ts`; `e2e/m01/recommend.spec.ts` (V23) | TC-M01-02 | PASS |
| `SC-M01-003` | A package is exposed as ready only when complete for its manifest. | `001` T073, T074 | `src/modules/m01/storage/packageWriter.test.ts`; `src/modules/m01/storage/readers.test.ts` (candidate không lộ); `e2e/m01/offline-package.spec.ts` (V10, V11) | — | PASS |
| `SC-M01-004` | Update failure never removes the previous ready package. | `001` T076 | `src/modules/m01/storage/packageWriter.test.ts`; `src/modules/m01/offline-package/packageOps.test.ts`; `e2e/m01/offline-package.spec.ts` (V12) | — | PASS |
| `SC-M01-005` | Every successful Start writes one complete v3 context with a new UUID handoff and an expiry 24 hours after … | `001` T056 | `src/modules/m01/start/buildContext.test.ts`; `e2e/m01/start.spec.ts` (V17) | — | PASS |
| `SC-M01-006` | Offline Start succeeds only from a ready package; otherwise it is blocked. | `001` T057 | `src/modules/m01/start/chooseStartPath.test.ts`; `e2e/m01/start.spec.ts` (V19, V20) | — | PASS |
| `SC-M01-007` | A package is ready only when every QR of every offline-required checkpoint, the offline route map (when carried) … | `001` T073, T025, T079 *(task tạo test)* | `src/modules/m01/offline-package/buildCandidate.test.ts`; `src/modules/m01/storage/readers.test.ts` (thiếu byte → `null`); `e2e/m01/offline-package.spec.ts` (V11) | — | PASS |
| `SC-M01-008` | Offline, the route details show the saved essential texts with the time they were saved and never claim they are … | `001` T051, T053 | `src/modules/m01/route-detail/RouteDetailPage.test.tsx`; `e2e/m01/route-detail.spec.ts` | — | PASS |
| `SC-M01-009` | Download is never blocked by a missing size estimate. | `001` T077 | `src/modules/m01/route-detail/OfflineDecisionDialog.test.tsx`; `e2e/m01/offline-package.spec.ts` (V9) | — | PASS |
| `SC-M01-010` | A route that needs no package (no offline-required checkpoint and no offline route map) can start online without … | `001` T072 | `src/modules/m01/start/chooseStartPath.test.ts`; `src/modules/m01/route-detail/RouteDetailPage.test.tsx` (tuyến B không qua dialog) | — | PASS |
| `SC-M01-011` | Every route kept by a catalog search has every word of the query in its name or in its checkpoint names, and no … | [CHG-SEARCH-2026-11-30-01](../specs/008-catalog-search/change-brief-CHG-SEARCH-2026-11-30-01.md) | `src/modules/m01/catalog/routeSearch.test.ts` | — | PASS |
| `SC-M01-012` | With the setting on, music starts after the first interaction on a visitor screen and never plays on an … | [CHG-MUSIC-2026-12-07-01](../specs/011-background-music/change-brief-CHG-MUSIC-2026-12-07-01.md) | `src/shared/music/music.test.tsx` | — | PASS |
| `SC-M01-013` | With the "Sound" switch off, no music and no sound effect is heard; with it on, only the places of BR-M01-019 and … | [CHG-AUDIO-2026-12-07-02](../specs/012-sound-and-button-motion/change-brief-CHG-AUDIO-2026-12-07-02.md) | `src/shared/music/sfx.test.ts` | — | PASS |

### 4.2 M02 — Field Quest Experience ([spec-M02.md](spec/spec-M02.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-M02-001` | Reusing a handoff never creates a second session. | `002` T027, T098 | `m02/storage/createSession.test.ts`; `session-start.spec.ts` V2, V4 | — | PASS |
| `SC-M02-002` | Scanning multiple QR for one checkpoint creates one visit. | `002` T035 | `m02/storage/recordVisit.test.ts`; `scan.spec.ts` V5 | — | PASS |
| `SC-M02-003` | Reload/offline use does not lose a recorded visit. | `002` T028 | `session-start.spec.ts` V3; `scan.spec.ts` V8 | — | PASS |
| `SC-M02-004` | Content failure does not undo valid check-in. | `002` T036 | `m02/scan/processScan.test.ts`; `m02/content/ContentPage.test.tsx`; `scan.spec.ts` V8 | — | PASS |
| `SC-M02-005` | Completion and visit coverage are distinguishable in data/reporting. | `002` T064 | `m02/sync/buildSyncRecord.test.ts` (`HOAN_TAT` với một phần điểm); `m02/storage/terminalTransition.test.ts` | — | PASS |
| `SC-M02-006` | Repeated identical sync creates no duplicate session or visit. | `002` T085 | `m02/sync/syncRunner.test.ts`; `sync.spec.ts` V24 (mất response → `IDENTICAL`, một lần ghi) | — | PASS |
| `SC-M02-007` | Synchronized payload contains no visitor PII. | `002` T011, T063 | `src/shared/contracts/sessionSyncRecord.m02.test.ts`; `m02/sync/buildSyncRecord.test.ts` | — | PASS |
| `SC-M02-008` | Scanning two different QR of one checkpoint shows two different contents and records one visit. | `002` T050 | `m02/content/ContentPage.test.tsx`; `m02/scan/processScan.test.ts` | — | PASS |
| `SC-M02-009` | A QR in a temporarily closed checkpoint or route never shows visit content, and an online `TEMPORARILY_CLOSED` or … | `002` T057 | `m02/scan/resolveScan.outside.test.ts`; `outside-closed.spec.ts` V14 | — | PASS |
| `SC-M02-010` | An expired or version 2 handoff never creates a session, and an existing session is never ended by handoff expiry. | `002` T026 | `m02/session/decideEntry.test.ts`; `m02/session/TripPage.entry.test.tsx`; `session-start.spec.ts` V2 | — | PASS |
| `SC-M02-011` | Audio/video controls never appear for an offline-required checkpoint or for package content. | `002` T050, T051 *(task tạo test)* | `m02/content/ContentPage.test.tsx`; `content.spec.ts` V10 | — | PASS |
| `SC-M02-012` | A missing offline resource is never reported as an invalid QR. | `002` T048 | `m02/content/selectContentSource.test.ts`; `content.spec.ts` V10b | — | PASS |
| `SC-M02-013` | No screen words a visit as proof that the visitor was physically at the place: a visit is labelled only "Đã quét … | `002` T015, T037, T094 | `m02/i18n/i18n.test.ts`; `m02/journey/RouteJourneyMap.test.tsx`; `no-presence-words.spec.ts` V28 (vi, en) | TC-MAS-06 | PASS |
| `SC-M02-014` | While online, a code added later to a journey checkpoint records that checkpoint's visit once, so a code change … | `002` T036, T039 *(task tạo test)* | `m02/scan/processScan.test.ts`; `scan.spec.ts` V6 | — | PASS |
| `SC-M02-015` | Recording the final checkpoint's visit always shows the end-of-trip prompt once, on the next opening of the trip … | `002` T067 | `m02/end/EndFlow.test.tsx`; `end.spec.ts` V16 | — | PASS |
| `SC-M02-016` | After the app is opened, no session older than 24 hours stays in progress; it becomes `HOAN_TAT` or `BO_DO` by the … | `002` T066 | `m02/session/autoEnd.test.ts`; `end.spec.ts` V19 | — | PASS |
| `SC-M02-017` | A printed code scanned with a phone's own camera while online always opens the visit point, with no language or … | `002` T078 | `m02/qr-link/QrLinkPage.test.tsx`; `qr-link.spec.ts` V20 | — | PASS |
| `SC-M02-018` | Opening a QR link never creates a session; it records a visit only when an in-progress session exists in the same … | `002` T077 | `m02/qr-link/freeVisitor.zeroRecords.test.tsx`; `m02/scan/resolveScan.free.test.ts`; `qr-link.spec.ts` V20 | — | PASS |
| `SC-M02-019` | Switching VI/EN changes the text and the audio/video shown at once; images and files without speech stay. | `002` T049 | `m02/journey/RouteJourneyMap.test.tsx`; `m02/content/ContentPage.test.tsx`; `content.spec.ts` V9 | — | PASS |
| `SC-M02-020` | Background music is never heard while an audio or video file plays or while the scanner camera is open. | [CHG-MUSIC-2026-12-07-01](../specs/011-background-music/change-brief-CHG-MUSIC-2026-12-07-01.md) | `src/shared/music/music.test.tsx` | — | PASS |
| `SC-M02-021` | Every scan result that makes a sound also shows its message on screen, and no sound effect is heard while an audio … | [CHG-AUDIO-2026-12-07-02](../specs/012-sound-and-button-motion/change-brief-CHG-AUDIO-2026-12-07-02.md) | `src/shared/music/sfx.test.ts` | — | PASS |

### 4.3 M03 — Operations & Content Administration ([spec-M03.md](spec/spec-M03.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-M03-001` | No route becomes selectable without bilingual metadata, required images and information, valid tags, at least one … | `003` T097, T185 | `src/modules/m03/validation/publishGaps.test.ts`; `supabase/tests/m03_us3_publish.test.sql` | — | PASS |
| `SC-M03-002` | Consumer never sees a partial new snapshot or public state. | `003` T099, T100 | `src/modules/m03/publication-review/PublicationReviewPage.route.test.tsx`; `supabase/tests/m03_us3_publish.test.sql` | — | PASS |
| `SC-M03-003` | Every journey-affecting publication creates a new version numbered consecutively and leaves the old snapshot … | `003` T116, T186 | `supabase/tests/m03_us4_revise.test.sql` | — | PASS |
| `SC-M03-004` | Changing the code of a visit point never leaves an active checkpoint without a working identifier: the last active … | `003` T078 | `src/modules/m03/visit-points/VisitPointLifecycle.test.tsx` | — | PASS |
| `SC-M03-005` | Stale save never overwrites newer administrative data. | `003` T115 | `src/modules/m03/editor/useDraftForm.stale.test.tsx`; `supabase/tests/m03_us4_revise.test.sql` | — | PASS |
| `SC-M03-006` | Closing a checkpoint deterministically updates the new journeys of every route that lists it and their outcomes … | `003` T133, T189 | `supabase/tests/m03_us6_operations.test.sql` | — | PASS |
| `SC-M03-007` | Identical session retry never duplicates a session or visit; changed retry is rejected. | `003` T154, T196 | `src/shared/contracts/sessionSyncRecord.cases.test.ts`; `supabase/tests/m03_us9_ingest_reports.test.sql` | — | PASS |
| `SC-M03-008` | Last active Reviewer cannot be removed or demoted. | `003` T059, T180 | `supabase/tests/m03_us1_accounts.test.sql` | — | PASS |
| `SC-M03-009` | A provider identity without a matching active application account cannot access any protected M03 operation. | `003` T056, T175 | `src/modules/m03/auth/LoginPage.test.tsx`; `supabase/tests/m03_03_access.test.sql`; `supabase/tests/m03_us1_accounts.test.sql` … | — | PASS |
| `SC-M03-010` | An empty environment can obtain exactly one initial Reviewer without exposing provisioning through the … | `003` T180 *(task tạo test)* | `supabase/tests/m03_us1_accounts.test.sql` | — | PASS |
| `SC-M03-011` | Invitation or password recovery never grants or changes an application role. | `003` T058 | `src/modules/m03/auth/InvitationPage.test.tsx`; `supabase/tests/m03_us1_accounts.test.sql` | — | PASS |
| `SC-M03-012` | Scanning two different QR objects of the same checkpoint returns two different contents; a scan never returns … | `003` T141, T191 | `src/shared/contracts/liveQrLookup.cases.test.ts`; `supabase/tests/m03_us7_lookup.test.sql` | — | PASS |
| `SC-M03-013` | No administrator can type or change an identifier; identifiers are unique, unguessable and never reused. | `003` T076 | `src/modules/m03/visit-points/VisitPointEditorPage.test.tsx` | — | PASS |
| `SC-M03-014` | Any administrator can publish their own draft only through the review screen, and every publication is audited … | `003` T146, T193 | `supabase/tests/m03_us8_history.test.sql` | — | PASS |
| `SC-M03-015` | The time tag always equals the tag derived from the duration, and contradictory tag combinations cannot be saved. | `003` T095 | `supabase/tests/m03_02_triggers.test.sql` (`timeTags` không nhập tay; `KHO` + `GROUP_GIA_DINH_CO_TRE` bị chặn) | — | PASS |
| `SC-M03-016` | Validation messages appear at the field in plain Vietnamese with no technical terms, and a failed save never loses … | `003` T124 | `src/modules/m03/editor/serverIssueMapping.test.tsx` | — | PASS |
| `SC-M03-017` | Live lookup distinguishes `VALID`, `TEMPORARILY_CLOSED` and `INVALID`, and never reports a source failure as … | `003` T191 *(task tạo test)* | `supabase/tests/m03_us7_lookup.test.sql` | — | PASS |
| `SC-M03-018` | *Đã bỏ ở v3.4, không tái dùng ID* | — | — | — | Không áp dụng |
| `SC-M03-019` | A route never reopens automatically. | `003` T189 *(task tạo test)* | `supabase/tests/m03_us6_operations.test.sql` | — | PASS |
| `SC-M03-020` | No publication or reopening creates a snapshot whose estimated offline size exceeds the ceiling (provisional 50 … | `003` T117 | `src/modules/m03/publication-review/PublicationReviewPage.revision.test.tsx` | — | PASS |
| `SC-M03-021` | Restoring an earlier version returns it as a pending draft that must pass review, and no history is lost. | `003` T144 | `src/modules/m03/history/RestoreAndDiscard.test.tsx`; `supabase/tests/m03_us8_history.test.sql` | — | PASS |
| `SC-M03-022` | Switching a route's offline route map on or off, or changing the marked map, creates a new journey version; a … | `003` T186 *(task tạo test)* | `supabase/tests/m03_us4_revise.test.sql` (offline map BR-M03-C16: không đánh dấu → không tạo version; đánh dấu → version mới, có trong snapshot) | — | PASS |
| `SC-M03-023` | A lookup of a QR in a closed checkpoint or route returns `TEMPORARILY_CLOSED` and no visit content. | `003` T141 *(task tạo test)* | `src/shared/contracts/liveQrLookup.cases.test.ts` | — | PASS |
| `SC-M03-024` | The snapshot size estimate never counts audio or video, and its absence never blocks a download. | `003` T021 | `src/shared/contracts/journeySnapshot.test.ts` | — | PASS |
| `SC-M03-025` | Audio and video are never attached to a QR object of an `OFFLINE_REQUIRED` checkpoint, and a checkpoint cannot be … | `003` T022, T073 | `src/shared/contracts/liveQrLookup.cases.test.ts`; `src/shared/contracts/liveQrLookup.test.ts` | — | PASS |
| `SC-M03-026` | No screen shows JSON, field names, code names of states, status codes or internal identifiers; every message comes … | `003` T123 | `e2e/m03/forbidden-words.spec.ts` | — | PASS |
| `SC-M03-027` | *Đã bỏ ở v3.6, không tái dùng ID* | — | — | — | Không áp dụng |
| `SC-M03-028` | A checkpoint is created and published once and can be listed by several routes; its content is never duplicated … | `003` T186, T193 *(task tạo test)* | `supabase/tests/m03_us4_revise.test.sql` (một điểm dừng nằm trong tuyến A và B); `supabase/tests/m03_us8_history.test.sql` | — | PASS |
| `SC-M03-029` | One change to a shared checkpoint updates every route that lists it together, or none of them. | `003` T186 *(task tạo test)* | `supabase/tests/m03_us4_revise.test.sql` (xuất bản điểm dừng tạo version mới cho cả tuyến A và B cùng lúc) | — | PASS |
| `SC-M03-030` | A route in `HOAT_DONG` always has at least one active checkpoint in its list; otherwise it is closed. | `003` T189 *(task tạo test)* | `supabase/tests/m03_us6_operations.test.sql` (`TAM_DONG:AUTO_NO_ACTIVE_CHECKPOINT`) | — | PASS |
| `SC-M03-031` | A checkpoint that a non-archived route lists cannot be archived. | `003` T132 | `src/modules/m03/operations/ArchiveDialog.test.tsx`; `supabase/tests/m03_us6_operations.test.sql` | — | PASS |
| `SC-M03-032` | A visit point's draft can always be previewed as visitors would see it before publication, and the preview is … | `003` T079 | `src/modules/m03/visit-points/preview/VisitorPreview.test.tsx` | — | PASS |
| `SC-M03-033` | One "Lưu bản nháp" saves the whole form or nothing, and a failed upload or save never removes files that were … | `003` T125 | `src/modules/m03/editor/noAutosave.test.tsx` | — | PASS |
| `SC-M03-034` | A visit point can be added only to a saved checkpoint that has a connectivity mode, and no QR identifier is … | `003` T075 | `src/modules/m03/checkpoint-library/CheckpointEditorPage.test.tsx`; `src/modules/m03/visit-points/VisitPointEditorPage.test.tsx` | — | PASS |
| `SC-M03-035` | The report page always states when the figures were last updated, that they are not real-time and that a visit is … | `003` T153 | `src/modules/m03/reports/ReportsPage.test.tsx`; `supabase/tests/m03_us9_ingest_reports.test.sql` | — | PASS |
| `SC-M03-036` | Every printed code opens the visitor web app at its public QR link when scanned with a phone's own camera, and the … | `003` T077 | `src/modules/m03/visit-points/qr-print/renderQr.test.ts` | — | PASS |
| `SC-M03-037` | A code image generated outside Production is always marked as a test code, and a code of an offline-required … | `003` T077 *(task tạo test)* | `src/modules/m03/visit-points/qr-print/renderQr.test.ts` (dấu bản thử ngoài Production, cảnh báo "Cần tải trước") | — | PASS |
| `SC-M03-038` | A session record whose visited checkpoints do not match the snapshot it names (identity, Vietnamese name or … | `003` T154, T196 *(task tạo test)* | `src/shared/contracts/sessionSyncRecord.cases.test.ts`; `supabase/tests/m03_us9_ingest_reports.test.sql` | — | PASS |
| `SC-M03-039` | Every published audio/video file carries its spoken language, and a visitor sees only the files of the chosen … | `003` T074 | `src/modules/m03/validation/visitPoint.test.ts`; `src/shared/contracts/liveQrLookup.test.ts` | — | PASS |
| `SC-M03-040` | After sign-out no protected M03 request succeeds until the administrator signs in again, and signing out changes … | `003` T060 | `src/modules/m03/auth/useSignOut.test.tsx` | — | PASS |

### 4.4 AI Integration ([spec-AI_integration.md](spec/spec-AI_integration.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-AI-001` | For every field in §5.1, pressing the translate button with Vietnamese text present fills the English input with … | `004` T034 | `e2e/m03/translate.spec.ts` (Q1, Q2) | TC-AI-01 | PASS |
| `SC-AI-002` | Changing the Vietnamese text or clearing the English input never changes the English input by itself. | `004` T010, T019, T025 *(task tạo test)* | `e2e/m03/translate.spec.ts` (Q5) | TC-AI-01 | PASS |
| `SC-AI-003` | With the translation service unavailable, pressing the button shows MSG-AI-FAILED with "Thử lại", and every editor … | `004` T010, T019, T025 *(task tạo test)* | `e2e/m03/translate.spec.ts` (Q8, Q9) | TC-AI-02 | PASS |
| `SC-AI-004` | No translation request reaches the service without an authenticated `ACTIVE` administrator, and the service … | `004` T032 | `supabase/functions/translate/index.test.ts` (401/403, không gọi dịch); quét `dist/` không có khóa (quickstart L4) | TC-AI-03 | PASS |
| `SC-AI-005` | A translation never saves a draft: leaving the editor after a translation without saving shows the unsaved-changes … | `004` T010, T019, T025 *(task tạo test)* | `e2e/m03/translate.spec.ts` (Q10) | — | PASS |
| `SC-AI-006` | A translation longer than its field limit is written in full and the field shows MSG-LIMIT-TEXT. | `004` T010, T019, T025 *(task tạo test)* | `e2e/m03/translate.spec.ts` (Q11) | — | PASS |

### 4.5 Mascot Mila ([spec-Mascot.md](spec/spec-Mascot.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-MAS-001` | With Mila enabled, every existing automated test of M01 and M02 passes unchanged, and the stored data and … | `005` T023, T074 | `e2e/m02/mascot-no-data-effect.spec.ts` | — | PASS |
| `SC-MAS-002` | On every screen and at 320–430 px width, Mila and its bubble never overlap the scanning frame, an action button … | `005` T026 | `e2e/m01/mascot-layout.spec.ts`; `e2e/m02/mascot-layout.spec.ts` | — | PASS |
| `SC-MAS-003` | A `TEMPORARILY_CLOSED` answer never shows Mila on the screen. | `005` T025 *(task tạo test)* | `e2e/m02/mascot-safety.spec.ts` | — | PASS |
| `SC-MAS-004` | No bubble appears while audio or video is playing. | `005` T025 *(task tạo test)* | `e2e/m02/mascot-safety.spec.ts` | — | PASS |
| `SC-MAS-005` | Recording the final checkpoint's visit shows the check-in feedback like any other visit, and the end-of-trip … | `005` T038, T117 *(task tạo test)* | `e2e/m02/mascot-visit.spec.ts` | — | PASS |
| `SC-MAS-006` | No catalog message contains a presence word (SC-M02-013), a must-scan-all statement, a "sent" claim before … | `005` T009, T101, T116 *(task tạo test)* | `src/shared/mascot/dialogue/catalog.test.ts` (từ cấm, ≤ 90 ký tự) | — | PASS |
| `SC-MAS-007` | With the device offline after the app shell is cached, every reaction of M02 shows its image and text. | `005` T053 | `e2e/m02/mascot-network.spec.ts` | — | PASS |
| `SC-MAS-008` | With reduced motion requested, no mascot animation runs. | `005` T032, T064, T104 *(task tạo test)* | `e2e/m01/mascot-intro.spec.ts` | — | PASS |
| `SC-MAS-009` | A free visitor never sees progress or celebration. | `005` T024, T031, T037 *(task tạo test)* | `src/shared/mascot/rules.test.ts` (khách tự do không có tiến độ, BR-MAS-14) | TC-MAS-05 | PASS |
| `SC-MAS-010` | Opening a public QR link shows its content without any mascot introduction or added delay. | `005` T032, T024, T031 *(task tạo test)* | `e2e/m02/mascot-qr-link.spec.ts`; `src/shared/mascot/rules.test.ts` | — | PASS |
| `SC-MAS-011` | With the motion control off, no animation of Mila and no decorative motion runs on any screen, and Mila stays … | `005` T083 | `e2e/m01/mascot-motion.spec.ts` | — | PASS |
| `SC-MAS-012` | No ambient gesture starts on a reading screen, during media, while a dialog is open or within … | `005` T024, T031, T037 *(task tạo test)* | `src/shared/mascot/rules.test.ts` (không cử chỉ khi trang đọc bài, scanner, media, dialog) | — | PASS |
| `SC-MAS-013` | Any sequence of taps never shows two bubbles at once, never restarts a running animation, and shows the dizzy … | `005` T024, T031, T037 *(task tạo test)* | `src/shared/mascot/rules.test.ts` (MAS-B-085 chóng mặt một lần mỗi lần tải trang; không chồng bong bóng) | — | PASS |
| `SC-MAS-014` | No animation of Mila that starts without a visitor action runs longer than 5 s unless the motion control is … | `005` T083 | `e2e/m01/mascot-motion.spec.ts` | — | PASS |
| `SC-MAS-015` | Every newly recorded visit (since v1.6 also the final one) shows exactly one check-in feedback: Mila's confirming … | `005` T098, T117 *(task tạo test)* | `e2e/m02/mascot-confirm.spec.ts` | — | PASS |
| `SC-MAS-016` | The introduction overlay appears at most once, only after the first language choice; one tap after the sentence is … | `005` T032, T064, T104 *(task tạo test)* | `e2e/m01/mascot-intro.spec.ts` (Q1, Q30, Q31, Q31b) | TC-MAS-01 | PASS |

### 4.6 Park Map ([spec-Map.md](spec/spec-Map.md))

| SC | Tiêu chí (trích spec) | Task / Change Brief | Bằng chứng kiểm thử | TC thủ công | Kết quả |
|---|---|---|---|---|---|
| `SC-MAP-001` | Offline & Hybrid fallback: Mở ứng dụng lần đầu có mạng, sau đó tắt mạng hoàn toàn: bong bóng vẫn mở được màn bản … | `015` T044 | `e2e/park-map.spec.ts`; `src/app/map/hybridStyle.test.ts`; `src/shared/map/pmtilesSource.test.ts` | TC-MAP-03 | PASS |
| `SC-MAP-002` | Bong bóng mờ tại chỗ: Sau 3 giây không thao tác, bong bóng đứng nguyên ở mép và giảm độ mờ (`opacity`) thay vì … | `015` T021 *(task tạo test)* | `src/app/map/MapBubble.test.tsx` | TC-MAP-01 | PASS |
| `SC-MAP-003` | Sóng 1 lần ở QR đầu tiên: Quét QR #1 của điểm dừng A → hiện chấm báo → mở bản đồ thấy A sáng + sóng 1 lần + hết … | `015` T036, T046 | `e2e/park-map.spec.ts`; `src/app/map/ParkMapHost.test.tsx` | TC-MAP-06 | PASS |
| `SC-MAP-004` | GPS cục bộ: Mở bản đồ lần đầu (chưa cấp quyền) hiện hộp thoại Mila hỏi 1 lần cho cả quét trong app và quét tự do … | `015` T046 | `e2e/park-map.spec.ts`; `src/app/map/MapOverlay.test.tsx`; `src/app/map/useGpsWatch.test.ts` | TC-MAP-07, TC-MAP-08 | PASS |
| `SC-MAP-005` | Hiệu năng: Thư viện bản đồ tách chunk lazy, không làm giảm điểm Lighthouse Mobile hiện có và không làm tăng CLS. | `015` T045 | `src/shared/map/architecture.test.ts` (không kéo `maplibre-gl`/`pmtiles` vào chunk đầu); `src/app/map/ParkMapHost.test.tsx` (nạp lazy) | TC-OPS-02 | PASS |
| `SC-MAP-006` | Khung nhìn sạch & Bottom sheet song ngữ: Trên màn điện thoại dọc (ví dụ `390 × 844`), mở Toàn cảnh không lộ khoảng … | `015` T030 *(task tạo test)* | `src/app/map/MapOverlay.test.tsx` (nhãn VI/EN, Toàn cảnh) | TC-MAP-02, TC-MAP-05 | PASS |
