# Documentation Index — Cúc Phương Quest V2

Chỉ mục toàn bộ tài liệu của Cúc Phương Quest V2. Bộ tài liệu V2 đã hoàn tất đợt rebaseline theo [M03 Documentation Refactor Runbook v2](../M03_Documentation_Refactor_Runbook_v2.md) (2026-10-28); từ đó repo đã có code cho M01, M02 và M03 (xem [README gốc](../README.md) §1 về trạng thái và cách chạy).

Spec M01, M02, M03, Spec AI Integration, Spec Mascot và Spec Park Map là behavioral/contract baseline (nguồn sự thật duy nhất). Architecture, function list, screen specs và data model là tài liệu dẫn xuất.

---

## 1. Product Baseline (Canonical Specifications)

- [Requirement Elicitation (PDF)](../Requirement%20Elicitation.pdf)
- [MVP Scope](../MVP-Scope.md)
- [Spec M01 — Route Planning & Preparation](spec/spec-M01.md)
- [Spec M02 — Field Quest Experience](spec/spec-M02.md)
- [Spec M03 — Operations & Content Administration](spec/spec-M03.md)
- [Spec AI Integration — Dịch theo yêu cầu cho M03](spec/spec-AI_integration.md)
- [Spec Mascot — Mila đồng hành cùng du khách M01/M02](spec/spec-Mascot.md) ([bộ thiết kế](mascot/README.md))
- [Spec Park Map — Bản đồ VQG Cúc Phương cho M01/M02](spec/spec-Map.md)

---

## 2. Architecture

- [Architecture Index](architecture/README.md)
- [System Context Diagram](architecture/context-diagram.md)
- [Usage Flow](architecture/usage-flow.md)
- [Sequence Diagrams](architecture/sequence-diagrams.md)
- [System Configuration](architecture/system-configuration.md)
- [Tech Stack](architecture/tech-stack.md)
- [Environment Configuration](architecture/environment.md)
- [Observability, SLI/SLO & Log Retention](architecture/observability-slo.md) ([Dashboard & Alerts](operations/))
- [Ma trận Truy vết Toàn trình (Traceability Matrix)](traceability-matrix.md)
- [Báo cáo Kiểm thử & Thẩm định Hệ thống (Test Report)](test-report.md) ([Ma trận Kịch bản AC & Nhật ký Bug — Excel](test-cases-and-bug-log.xlsx))
- [Nhật ký Sử dụng AI & Kiểm duyệt Con người (AI Usage Log)](ai-usage-log.md)

---

## 3. Function Lists

- [Function List M01](function%20list/function-list-M01.md)
- [Function List M02](function%20list/function-list-M02.md)
- [Function List M03](function%20list/function-list-M03.md)
- [Function List AI](function%20list/function-list-AI.md)
- [Function List Mascot](function%20list/function-list-Mascot.md)
- [Function List Park Map](function%20list/function-list-Map.md)

---

## 4. Screen Inventory & Specifications

- [Screen Inventory và Quy ước](../screens/screen%20list/README.md)
- [Screen List M01](../screens/screen%20list/screen-list-M01.md) | [M01 Screen Specs](../screens/screen-spec/M01/)
- [Screen List M02](../screens/screen%20list/screen-list-M02.md) | [M02 Screen Specs](../screens/screen-spec/M02/)
- [Screen List M03](../screens/screen%20list/screen-list-M03.md) | [M03 Screen Specs](../screens/screen-spec/M03/)
- [Design System](design/design-system.md)

---

## 5. Data Modeling & Persistence (S1 to Physical Schema)

- [01 — Canonical Entity Dictionary](../data/01-entity-dictionary.md)
- [02 — Direct CRUD Matrix](../data/02-crud-matrix.md)
- [03 — ERD Source](../data/03-erd.mmd), [ERD Preview](../data/03-erd-preview.md) & [ERD Review](../data/03-erd-review.md)
- [04 — Logical Data Model](../data/04-data-model.md) & [DBML](../data/04-data-model.dbml)
- [08 — Data Acceptance Criteria (DAC)](../data/08-data-acceptance-criteria.md) (*V2 — hoàn tất, 118 tiêu chí*)
- [05 — Data Review Gate](../data/05-review.md) (*V2 — PASS, 2026-10-28*)
- [06 — Physical Schema](../data/06-physical-schema.md) (*V2 — thiết kế vật lý; đã hiện thực bằng 16 migration trong `supabase/migrations/` trên cả stack local và Supabase Cloud*)

> **Lưu ý về phạm vi:**  
> - data/06-physical-schema.md là tầng tài liệu dữ liệu cuối cùng của V2; phần hiện thực (16 SQL migration, RPC, 15 file pgTAP) nằm trong `supabase/` theo change brief CHG-M03-2026-10-30-01 và các change brief mở rộng (`007`, `010`), đã áp trên cả stack local và Supabase Cloud theo CHG-M03-2026-11-05-01.
> - data/05-review.md (review gate) và data/06-physical-schema.md đã được làm lại cho V2 (2026-10-28). Khi Physical Schema đổi, migration phải được viết mới (forward), không sửa migration đã có.
> - Các tài liệu downstream cũ như Field Mapping (data/schema/field-mapping.md), Seed Data (data/seed/**), Storage Validation (data/07-storage-validation.md) và implementation packages không thuộc active documentation set của V2.

---

## 6. Implementation Packages (Spec-Kit)

Mỗi gói là bản dẫn xuất từ spec của module, gồm spec, plan, research, data-model, contracts, quickstart, tasks và `validation-report.md` (chỉ ghi lệnh đã chạy thật; phần chưa chạy là `NOT RUN`).

| Gói | Module | Trạng thái |
|---|---|---|
| [001-m01-route-planning-preparation](../specs/001-m01-route-planning-preparation/) | M01 | Đã cài đặt (106/106 task) |
| [002-m02-field-quest-experience](../specs/002-m02-field-quest-experience/) | M02 | Đã cài đặt (106/106 task) |
| [003-m03-operations-content-administration](../specs/003-m03-operations-content-administration/) | M03 | Đã cài đặt frontend & backend và triển khai cloud (`209/210` task, `CHG-M03-2026-11-05-01`: Single Vercel Project + Single Supabase Cloud Project, 16 migration, 4 Edge Functions); còn T209 chốt hằng provisional trước khi in tem hàng loạt |
| [004-ai-translation](../specs/004-ai-translation/) | AI Integration (dùng cho M03) | Đã cài đặt (34/34 task) và deploy Edge Function `translate` lên cloud |
| [005-visitor-mascot](../specs/005-visitor-mascot/) | Mascot Mila (màn du khách M01/M02) | Đã cài đặt hoàn chỉnh (142/142 task, đồng bộ `spec-Mascot.md` v1.11, 48 ảnh WebP Mila); bật/tắt qua `VITE_FEATURE_MASCOT` |
| [006-visitor-motion](../specs/006-visitor-motion/) | Motion & micro-interactions (màn du khách M01/M02) | Đã cài đặt 58/59 task qua cả 3 đợt (`CHG-MOTION-2026-11-24-01`); còn T055 chờ 3 ảnh khung phụ |
| [007](../specs/007-recommend-filters/)–[014](../specs/014-perf-images/) | Change briefs cải tiến trải nghiệm & hiệu năng | Đã cài đặt trên `main`: lọc gợi ý tuyến & hướng dẫn viên (`007`, `010`), tìm kiếm tuyến (`008`), thẻ tuyến (`009`), nhạc nền & âm thanh/nút (`011`, `012`), tinh chỉnh UI du khách (`013`), tối ưu ảnh tải đầu (`014`) |
| [015-park-map](../specs/015-park-map/) | Park Map — Bản đồ VQG Cúc Phương (màn du khách M01/M02, chỉ frontend) | Đã cài đặt và merge vào `main` tới `spec-Map.md` v1.6 (PR #122–#126, 2026-12-19): nền Hybrid OpenFreeMap toàn Việt Nam khi online + PMTiles Cúc Phương 100% offline, 15/17 điểm dừng kèm ảnh lưu offline, popup Mila hỏi bật GPS cục bộ lần đầu; đã kiểm thử thiết bị thật (T049, `TC-MAP-01..08`), còn đo lại Lighthouse sau PR #126 (T048) — [validation report](../specs/015-park-map/validation-report.md) |

Quy tắc chung của repo: [AGENTS.md](../AGENTS.md); constitution: [.specify/memory/constitution.md](../.specify/memory/constitution.md).
