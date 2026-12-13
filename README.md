# Cúc Phương Quest

Ứng dụng web (PWA) cho Vườn quốc gia Cúc Phương:

- **Du khách** chọn tuyến tham quan, tải trước nội dung cho khu vực không có sóng, rồi quét mã QR dọc đường để đọc giới thiệu về cây, con, địa điểm.
- **Nhân viên vườn** soạn và xuất bản tuyến, điểm dừng, mã QR, đóng/mở tuyến khi cần, quản lý tài khoản và xem báo cáo.

Repository làm theo hướng **spec-first**: đặc tả nghiệp vụ là nguồn sự thật, mọi tài liệu thiết kế, gói triển khai và code đều dẫn xuất từ đặc tả. Trước khi sửa bất kỳ thứ gì, đọc [AGENTS.md](AGENTS.md).

---

## 1. Trạng thái (cập nhật 2026-12-11)

Hệ thống là một modular monolith gồm ba module logic, chạy chung một website và một backend Supabase.

| Module | Làm gì | Đặc tả | Code |
|---|---|---|---|
| **M01 — Route Planning & Preparation** | Chọn ngôn ngữ, xem và gợi ý tuyến, tải gói offline, bắt đầu chuyến đi | [Spec v3.2](docs/spec/spec-M01.md) | ✅ Xong ([gói 001](specs/001-m01-route-planning-preparation/), 106/106 task) |
| **M02 — Field Quest Experience** | Phiên thực địa, quét QR, hiển thị nội dung, kết thúc chuyến, đồng bộ ẩn danh | [Spec v3.6](docs/spec/spec-M02.md) | ✅ Xong ([gói 002](specs/002-m02-field-quest-experience/), 106/106 task; giao diện và luồng kết thúc chuyến đã cập nhật tới v3.6); còn checklist trên thiết bị thật |
| **M03 — Operations & Content Administration** | Đăng nhập quản trị, tuyến, thư viện điểm dừng, mã QR, xem lại và xuất bản, đóng/mở, báo cáo, nhật ký | [Spec v3.7](docs/spec/spec-M03.md) | ✅ Frontend và backend xong ([gói 003](specs/003-m03-operations-content-administration/), 203/210 task; còn lại thuộc Phase 16) |

Ngoài ba module còn các năng lực dùng chung (không phải module nghiệp vụ mới):

- **AI Integration** — nút "→" dịch ô tiếng Việt sang ô tiếng Anh theo yêu cầu trong các editor M03 ([Spec v1.0](docs/spec/spec-AI_integration.md), priority Could, [gói 004](specs/004-ai-translation/): ✅ 34/34 task).
- **Mascot Mila** — rái cá đồng hành của du khách trên các màn M01/M02, chỉ ở frontend ([Spec v1.10](docs/spec/spec-Mascot.md), priority Could, [bộ thiết kế](docs/mascot/README.md), [gói 005](specs/005-visitor-mascot/): ✅ 142/142 task — US1–US9, ảnh Mila, lớp phủ giới thiệu, xác nhận lượt quét thay toast, ba cấp ăn mừng, hướng dẫn theo màn và các đợt tinh chỉnh giao diện M01/M02 tới v1.10; bật/tắt qua `VITE_FEATURE_MASCOT`, mặc định `off` trong `.env.example`, bật `on` trong `.env.fake` và `.env.e2e`).
- **Motion & micro-interactions** — hiệu ứng chuyển động trên màn du khách M01/M02, chỉ ở frontend ([gói 006](specs/006-visitor-motion/), change brief CHG-MOTION-2026-11-24-01, priority Could: ✅ 58/59 task qua cả 3 đợt — công tắc "Hiệu ứng chuyển động" dùng chung ở màn Tài nguyên, phản hồi chạm, thanh tiến trình hành trình và tải gói, View Transitions, hiện thẻ khi cuộn, skeleton shimmer, confetti lá và hiệu ứng rừng; còn T055 chờ làm lại 3 ảnh khung phụ).
- **Park Map (Bản đồ VQG Cúc Phương)** — bong bóng bản đồ kéo thả lấp ló trên màn du khách M01/M02, chạy 100% offline bằng vector tiles (`MapLibre GL JS` + `PMTiles`), hiển thị 17 điểm dừng tĩnh khớp theo `checkpointId` với lượt ghé M02 và định vị GPS cục bộ ([Spec v1.1](docs/spec/spec-Map.md), priority Could, [gói 015](specs/015-park-map/), change brief [CHG-MAP-2026-12-11-01](specs/015-park-map/change-brief-CHG-MAP-2026-12-11-01.md) **APPROVED** 2026-12-11 — đã cài đặt trên branch `feat/015-park-map` (2026-12-14): `npm run ci` PASS, E2E Park Map 7/7; còn đo Lighthouse trên Production và kiểm thiết bị thật — xem [validation report](specs/015-park-map/validation-report.md)).

**Môi trường cloud (M03 Phase 16):** đã dựng Single Vercel Project + Single Supabase Cloud Project theo [change brief CHG-M03-2026-11-05-01](specs/003-m03-operations-content-administration/change-brief-CHG-M03-2026-11-05-01-deployment.md) và [cloud-runbook.md](specs/003-m03-operations-content-administration/cloud-runbook.md) (đã áp 14 migration, deploy 3 Edge Functions `session-intake`, `admin-accounts`, `translate`, cấu hình Auth/SMTP và cấp tài khoản Quản lý đầu tiên); đang hoàn tất smoke check và kiểm thử thiết bị thật (T203–T209) trước khi phát hành chính thức.

Phạm vi Must/Should/Could/Won't: [MVP-Scope.md](MVP-Scope.md) · Tài liệu cho người dùng: [Hướng dẫn sử dụng Cúc Phương Quest (PDF)](Hướng%20dẫn%20sử%20dụng%20Cúc%20Phương%20Quest.pdf).

---

## 2. Chạy thử trên máy

Mục này dành cho lập trình viên chạy app trên máy của mình, nên mọi địa chỉ đều là `localhost`. Mật khẩu và tài khoản dưới đây là dữ liệu giả, không tồn tại trên website thật. Địa chỉ website thật không ghi trong repo.

Yêu cầu: **Node.js 24** và npm. Sau khi clone:

```bash
npm ci
```

### 2.1 Không cần backend — trang quản trị M03 với dữ liệu giả

```bash
npm run dev:fake
```

Mở <http://localhost:5174/admin/login>. Mật khẩu chung `Matkhau-thu-123`:

| Tài khoản | Vai trò |
|---|---|
| `reviewer@example.test` | Quản lý (đủ quyền) |
| `staff@example.test` | Nhân viên nội dung |
| `locked@example.test` | Tài khoản bị khóa (để thử lỗi) |

Dữ liệu nằm trong bộ nhớ trình duyệt: lúc đầu chỉ có tài khoản, chưa có tuyến hay điểm dừng; tải lại trang là mất. Phần du khách (M01, M02) cần backend nên không có dữ liệu ở chế độ này.

### 2.2 Đầy đủ — stack Supabase local

Cần thêm **Docker Desktop** và **Supabase CLI**.

```bash
supabase start        # dựng Postgres, Auth, Storage, Edge Functions trong Docker
supabase db reset     # chạy 14 migration trong supabase/migrations và nạp supabase/seed.sql
supabase status       # lấy API URL và publishable key
```

Tạo `.env.local` (đã bị `.gitignore` bỏ qua) với giá trị từ `supabase status`, theo mẫu [.env.example](.env.example):

```bash
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key local>
VITE_QR_PUBLIC_BASE_URL=http://localhost:5173
VITE_FEATURE_MASCOT=on
```

Rồi `npm run dev` và mở <http://localhost:5173> (du khách) hoặc <http://localhost:5173/admin/login> (quản trị). Đổi `VITE_FEATURE_MASCOT=off` nếu muốn chạy không có mascot Mila. Seed local tạo cùng ba tài khoản ở bảng trên; tuyến và điểm dừng tạo qua giao diện quản trị.

**Không** trỏ app local tới Supabase Cloud. `supabase link` và `db push` chỉ do người vận hành cloud chạy, theo change brief triển khai; không seed và không reset trên cloud.

### 2.3 Lệnh kiểm tra

| Lệnh | Việc |
|---|---|
| `npm run ci` | Typecheck, lint token (không màu/px viết tay ngoài `tokens.css`), unit test (Vitest), build |
| `npm run e2e` | E2E Playwright trên dữ liệu giả (project `m03`, `m01`, `m02`, `m02-cam-evil`); máy bị quá tải thì thêm `-- --workers=4` |
| `PW_LOCAL_STACK=1 npx playwright test --project=m03-local-stack --workers=1` | E2E M03 trên stack local |
| `supabase test db` | pgTAP trong `supabase/tests` trên stack local |

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) chạy `verify` (`npm run ci`) và `e2e` cho mọi push và pull request; job `local-stack` (Supabase trong runner, pgTAP, contract và E2E local) chỉ chạy khi push vào `main` hoặc chạy tay.

---

## 3. Công nghệ

React + TypeScript + Vite (PWA, React Router data mode, CSS Modules với design token), Dexie/IndexedDB cho dữ liệu offline của du khách, Supabase (Postgres với RPC và RLS, Auth, Storage, Edge Functions chạy Deno), Zod, Vitest + Testing Library, Playwright, pgTAP. Chi tiết và lý do: [tech-stack.md](docs/architecture/tech-stack.md).

---

## 4. Cấu trúc repository

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/` | **Đặc tả nghiệp vụ** — nguồn sự thật về hành vi và contract |
| `docs/function list/`, `docs/architecture/`, `docs/design/`, `docs/mascot/` | Function list, kiến trúc, design system, bộ thiết kế mascot Mila (dẫn xuất từ spec) |
| `screens/` | Danh mục màn hình, đặc tả từng màn, mockup HTML tĩnh và demo tương tác M03 |
| `data/` | Mô hình dữ liệu S1 → S4, tiêu chí chấp nhận dữ liệu (DAC), review gate, Physical Schema |
| `specs/` | Gói triển khai Spec-Kit (`001`–`015`): spec, plan, research, contracts, tasks, validation report |
| `src/app/` | Khung ứng dụng: router, PWA, cập nhật service worker, host mascot Mila |
| `src/modules/m01/`, `src/modules/m02/`, `src/modules/m03/` | Code của từng module |
| `src/shared/` | UI dùng chung, design token, hiệu ứng chuyển động (`motion`), engine `mascot`, cấu hình, Supabase client, contract dùng chung, IndexedDB |
| `assets/` | Tài nguyên tĩnh dùng chung (`assets/icons/` SVG/PWA icon, `assets/mascot/` ảnh Mila) |
| `supabase/` | Migration, seed local, Edge Functions (`admin-accounts`, `session-intake`, `translate`), pgTAP, script cấp Quản lý đầu tiên |
| `e2e/` | Test Playwright của M01, M02 và M03 |
| `vercel.json` | Cấu hình rewrite SPA và cache header cho Single Vercel Project |
| `.specify/`, `.claude/skills/` | Constitution và skill Spec-Kit |

---

## 5. Bản đồ tài liệu

### A. Đặc tả (nguồn sự thật)
- [Spec M01 — Route Planning & Preparation](docs/spec/spec-M01.md)
- [Spec M02 — Field Quest Experience](docs/spec/spec-M02.md)
- [Spec M03 — Operations & Content Administration](docs/spec/spec-M03.md)
- [Spec AI Integration — dịch theo yêu cầu cho M03](docs/spec/spec-AI_integration.md)
- [Spec Mascot — Mila đồng hành cùng du khách M01/M02](docs/spec/spec-Mascot.md)
- [Spec Park Map — Bản đồ VQG Cúc Phương cho M01/M02](docs/spec/spec-Map.md)
- [MVP Scope](MVP-Scope.md)

### B. Function list
- [M01](docs/function%20list/function-list-M01.md) · [M02](docs/function%20list/function-list-M02.md) · [M03](docs/function%20list/function-list-M03.md) · [AI](docs/function%20list/function-list-AI.md) · [Mascot](docs/function%20list/function-list-Mascot.md) · [Park Map](docs/function%20list/function-list-Map.md)

### C. Kiến trúc
- [Tổng quan kiến trúc](docs/architecture/README.md)
- [Context diagram](docs/architecture/context-diagram.md) · [Usage flow](docs/architecture/usage-flow.md) · [Sequence diagrams](docs/architecture/sequence-diagrams.md)
- [System configuration](docs/architecture/system-configuration.md) · [Tech stack](docs/architecture/tech-stack.md) · [Environment](docs/architecture/environment.md)

### D. Màn hình và giao diện
- [Danh mục màn hình và quy ước](screens/screen%20list/README.md)
- Screen list: [M01](screens/screen%20list/screen-list-M01.md) · [M02](screens/screen%20list/screen-list-M02.md) · [M03](screens/screen%20list/screen-list-M03.md)
- Screen spec: [M01](screens/screen-spec/M01/) · [M02](screens/screen-spec/M02/) · [M03](screens/screen-spec/M03/)
- [Mockup HTML](screens/html/) · [Demo tương tác M03](screens/html/interactive/README.md)
- [Design system](docs/design/design-system.md)

### E. Dữ liệu
- [S1 — Entity Dictionary](data/01-entity-dictionary.md) (16 entity) · [S2 — CRUD Matrix](data/02-crud-matrix.md)
- [S3 — ERD](data/03-erd.mmd) · [ERD preview](data/03-erd-preview.md) · [ERD review](data/03-erd-review.md)
- [S4 — Logical Data Model](data/04-data-model.md) · [DBML](data/04-data-model.dbml)
- [Data Acceptance Criteria](data/08-data-acceptance-criteria.md) (118 tiêu chí) · [Review gate](data/05-review.md) (PASS 2026-10-28)
- [Physical Schema](data/06-physical-schema.md) — thiết kế vật lý; đã hiện thực bằng 14 migration trong `supabase/migrations/` (stack local và Supabase Cloud)

### F. Gói triển khai (Spec-Kit) và tài liệu vận hành
- [001 — M01](specs/001-m01-route-planning-preparation/) · [002 — M02](specs/002-m02-field-quest-experience/) · [003 — M03](specs/003-m03-operations-content-administration/) · [004 — AI Integration](specs/004-ai-translation/) · [005 — Mascot Mila](specs/005-visitor-mascot/) · [006 — Motion](specs/006-visitor-motion/) · [015 — Park Map](specs/015-park-map/)
- Mỗi gói có `validation-report.md` ghi lệnh đã chạy thật và phần `NOT RUN`.
- [Cloud Runbook (T203–T209)](specs/003-m03-operations-content-administration/cloud-runbook.md) · [Hướng dẫn sử dụng Cúc Phương Quest (PDF)](Hướng%20dẫn%20sử%20dụng%20Cúc%20Phương%20Quest.pdf)

---

## 6. Quy tắc làm việc

1. **Spec trước.** Thay đổi hành vi hay contract thì sửa spec trước, rồi mới đồng bộ tài liệu dẫn xuất và code. Không tự thêm requirement.
2. **Quy tắc repo:** [AGENTS.md](AGENTS.md) (chính), [CLAUDE.md](CLAUDE.md) (frontend: token, icon từ `assets/icons/`), [constitution](.specify/memory/constitution.md) 2.3.0.
3. **Code** chỉ trong phạm vi change brief và plan đã duyệt. Thao tác trên cloud chỉ do người vận hành cloud chạy, theo change brief triển khai.
4. **Git:** mỗi phase hoặc user story một branch, pull request vào `main`.
5. **Không** commit secret, `.env.local`, dữ liệu thật hay định danh production.

Lịch sử rebaseline tài liệu V2 (P0–P11): [M03 Documentation Refactor Runbook v2](M03_Documentation_Refactor_Runbook_v2.md).
