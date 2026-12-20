# Architecture Documents

| Tài liệu | Góc nhìn | Nguồn chính |
|---|---|---|
| [Context diagram](context-diagram.md) | Tác nhân, ranh giới M01–M03 và contract liên module | Spec M01–M03 |
| [Usage flow](usage-flow.md) | Các flowchart nghiệp vụ, đánh số UF-01…UF-09 | Block nguyên văn trong spec M01–M03 |
| [Sequence diagrams](sequence-diagrams.md) | Thứ tự tương tác, đánh số SD-01…SD-05 | Block nguyên văn trong spec M01–M03 và Spec AI Integration |
| [System configuration](system-configuration.md) | Runtime components, ownership, data flow, offline architecture và integration contracts | Constraint đã xác nhận trong spec M01–M03 |
| [Tech stack](tech-stack.md) | Canonical technology choices, responsibility, tooling và MVP non-goals | Approved technical decisions và repository inventory |
| [Environment configuration](environment.md) | Single Cloud Application Environment, Local Development Workstation, configuration variables, migration controls và public/secret boundary | Approved architecture decision, Spec M01–M03 và repository inventory |
| [Observability & SLO](observability-slo.md) | SLI/SLO, Error Budget 30 ngày, Log Retention, chuẩn JSON log, correlation, Prometheus RED/USE và kiểm định hiệu năng | [performance-observability-plan.md](performance-observability-plan.md), [CHG-OBS-2026-12-08-01](../operations/change-brief-CHG-OBS-2026-12-08-01.md) |

## Quy ước bảo trì

- `usage-flow.md` và `sequence-diagrams.md` chỉ tổng hợp diagram đã tồn tại trong spec; không tự sửa node, participant hoặc nhánh.
- `context-diagram.md` là sơ đồ tổng hợp liên module, vì vậy có thể chuẩn hóa tên nhưng không được tạo contract mới.
- `system-configuration.md` là runtime architecture; `tech-stack.md` sở hữu technology choices và `environment.md` sở hữu environment-specific configuration.
- Technology được đánh dấu `Selected` khi đã có approved technical decision; `Present` / `Implemented` chỉ dùng khi artifact thực sự tồn tại trong repository. Toàn bộ M01, M02, M03 cùng AI Integration, Mascot Mila, Motion và Park Map đã có code trong `src/` & `supabase/` và đã triển khai lên Single Vercel Project + Single Supabase Cloud Project (xem [README gốc](../../README.md) §1).
- Secret value không được đưa vào repository hoặc documentation; `environment.md` chỉ quản lý tên biến, classification và placement.
- Khi một spec thay đổi diagram hoặc contract, phải cập nhật tài liệu architecture và chạy lại kiểm tra đối chiếu.

## Baseline hiện tại

Technical decisions: [Tech Stack](tech-stack.md) §§2–8, 13; [Environment Configuration](environment.md) §§2–12; [System Configuration](system-configuration.md), Runtime decisions. Baseline là **Modular Monolith** với **M01 / M02 / M03 — Logical Modules**, một shared React/TypeScript/Vite PWA trong **Single Vercel Project**, và **Single Supabase Cloud Project** làm **Shared Backend** trong đúng một **Single Cloud Application Environment**. **Local Development Workstation** phục vụ development/testing nhưng không phải hosted environment. Deployment history không tạo environment thứ hai.

- M01: [`spec-M01.md`](../spec/spec-M01.md) v3.8, status MVP implementation baseline (cập nhật 2026-12-07).
- M02: [`spec-M02.md`](../spec/spec-M02.md) v3.8, status MVP implementation baseline (cập nhật 2026-12-07).
- M03: [`spec-M03.md`](../spec/spec-M03.md) v3.9, status MVP implementation baseline (cập nhật 2026-11-30).
- AI Integration: [`spec-AI_integration.md`](../spec/spec-AI_integration.md) v1.0, dịch vi → en theo yêu cầu cho editor M03 (Could, 2026-11-03). Usage flow không có flow riêng cho năng lực này.
- Mascot Mila: [`spec-Mascot.md`](../spec/spec-Mascot.md) v1.11, đồng hành frontend trên màn du khách M01/M02 (Could, 2026-11-28).
- Park Map: [`spec-Map.md`](../spec/spec-Map.md) v1.6, bản đồ VQG Cúc Phương trên màn du khách M01/M02 (Could, 2026-12-19).

Trạng thái hiện thực (2026-12-20): Toàn bộ M01, M02, M03, AI Integration, Mascot Mila, Motion, Park Map v1.6 và tầng Observability đã được triển khai trên `main` và deploy Production tại <https://cuc-phuong-innovation.vercel.app/> (16 SQL migration + 4 Edge Functions). Một số bảng trạng thái lịch sử trong [tech-stack.md](tech-stack.md) và [environment.md](environment.md) giữ mốc theo thời điểm viết — xem [README gốc](../../README.md) §1 cho trạng thái triển khai mới nhất.
