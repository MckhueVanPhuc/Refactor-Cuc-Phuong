# Cúc Phương Quest

Ứng dụng web (PWA) hướng dẫn tham quan và quản trị nội dung cho **Vườn quốc gia Cúc Phương**, phát triển theo quy trình **spec-first**: đặc tả nghiệp vụ trong `docs/spec/` là nguồn sự thật, mọi tài liệu thiết kế, gói triển khai Spec-Kit (`specs/`) và code (`src/`, `supabase/`) đều dẫn xuất từ đặc tả. Trước khi sửa bất kỳ thứ gì, đọc [AGENTS.md](AGENTS.md).

- **Live Production (Vercel):** <https://cuc-phuong-innovation.vercel.app/>
- **Trang quản trị M03:** <https://cuc-phuong-innovation.vercel.app/admin/login>
- **Hướng dẫn sử dụng:** [Hướng dẫn sử dụng Cúc Phương Quest (PDF)](Hướng%20dẫn%20sử%20dụng%20Cúc%20Phương%20Quest.pdf)
- **Khảo sát & Khai thác yêu cầu (Requirement Elicitation):** [Requirement Elicitation (PDF)](Requirement%20Elicitation.pdf)
- **Báo cáo kiểm thử & Nhật ký Bug:** [Test Report](docs/test-report.md) · [Kịch bản AC & Bug Log (Excel)](docs/test-cases-and-bug-log.xlsx)
- **Ma trận truy vết Spec → Code → Test:** [Traceability Matrix](docs/traceability-matrix.md) (gồm [độ phủ 100/100 tiêu chí chấp nhận `SC-*`](docs/traceability-matrix.md#4-ma-trận-phủ-tiêu-chí-chấp-nhận-success-criteria--task--test--kết-quả))
- **Nhật ký sử dụng AI & Human Review:** [AI Usage Log](docs/ai-usage-log.md)

---

## Định vị sản phẩm (Product Framing)

- **Vấn đề:** Nhiều tuyến sâu trong Vườn quốc gia Cúc Phương bị mất sóng di động; du khách thiếu hướng dẫn song ngữ tin cậy theo từng điểm dừng, còn cán bộ Vườn khó cập nhật nội dung kịp thời, đóng tạm điểm gặp sự cố và theo dõi lượt tham quan mà không xâm phạm quyền riêng tư.
- **Người dùng mục tiêu:** (1) **Du khách theo tuyến** cần chọn tuyến, tải trước nội dung offline, quét QR dọc đường và xem bản đồ tham khảo; (2) **Khách tự do** quét mã QR bất kỳ bằng camera điện thoại để đọc nhanh không cần chọn tuyến; (3) **Nhân viên nội dung** & **Quản lý Vườn** biên tập, xuất bản an toàn, đóng/mở tuyến khẩn cấp và xem báo cáo vận hành.
- **Giá trị cốt lõi:** PWA chạy trực tiếp trên trình duyệt điện thoại (không cần cài app), tải gói offline gọn nhẹ, check-in QR hoạt động cả khi mất sóng, đồng bộ phiên kết thúc ẩn danh (không thu thập PII/GPS), kết hợp quy trình xuất bản atomic có snapshot bất biến, lịch sử khôi phục và nhật ký kiểm toán.
- **Phạm vi MVP:** Phân tách rõ `Must` / `Should` / `Could` / `Won't` trong [MVP-Scope.md](MVP-Scope.md) (luồng cốt lõi `Must`: xuất bản tuyến/điểm dừng/QR → chọn tuyến & Start → phiên thực địa & quét QR → khách tự do; phần mở rộng `Should`/`Could`: gói offline, đồng bộ & báo cáo, dịch AI, mascot Mila, motion/âm thanh, bản đồ VQG Cúc Phương).

---

## 1. Trạng thái (cập nhật 2026-12-20)

Hệ thống là một **modular monolith** gồm ba module logic, chạy chung một Single Vercel Project và một Single Supabase Cloud Project.

| Module | Làm gì | Đặc tả | Code |
|---|---|---|---|
| **M01 — Route Planning & Preparation** | Chọn ngôn ngữ VI/EN, xem/tìm kiếm/gợi ý tuyến, tải gói offline, bắt đầu chuyến đi (`SelectedRouteContext v3`) | [Spec v3.8](docs/spec/spec-M01.md) | ✅ Xong ([gói 001](specs/001-m01-route-planning-preparation/), 106/106 task + gói `007`–`014`) |
| **M02 — Field Quest Experience** | Phiên thực địa, quét QR (trong app & từ camera), hiển thị nội dung online/offline, khách tự do, kết thúc chuyến, đồng bộ ẩn danh | [Spec v3.8](docs/spec/spec-M02.md) | ✅ Xong ([gói 002](specs/002-m02-field-quest-experience/), 106/106 task; cập nhật tới v3.8); còn checklist trên thiết bị thật |
| **M03 — Operations & Content Administration** | Đăng nhập quản trị, tuyến, thư viện điểm dừng dùng chung, mã QR, màn xem lại & xuất bản, snapshot bất biến, đóng/mở khẩn cấp, báo cáo, tài khoản, nhật ký | [Spec v3.9](docs/spec/spec-M03.md) | ✅ Frontend và backend xong ([gói 003](specs/003-m03-operations-content-administration/), 209/210 task; 16 migration + Edge Functions; còn chốt hằng provisional T209 trước khi in tem hàng loạt) |

Ngoài ba module còn các năng lực dùng chung và đợt cải tiến (không phải module nghiệp vụ mới):

- **AI Integration** — nút "→" dịch ô tiếng Việt sang ô tiếng Anh theo yêu cầu trong các editor M03 ([Spec v1.0](docs/spec/spec-AI_integration.md), priority Could, [gói 004](specs/004-ai-translation/): ✅ 34/34 task).
- **Mascot Mila** — rái cá đồng hành của du khách trên các màn M01/M02, chỉ ở frontend ([Spec v1.11](docs/spec/spec-Mascot.md), priority Could, [bộ thiết kế](docs/mascot/README.md), [gói 005](specs/005-visitor-mascot/): ✅ 142/142 task; bật/tắt qua `VITE_FEATURE_MASCOT`, mặc định `off` trong `.env.example`, bật `on` trong `.env.fake`, `.env.e2e` và Production).
- **Motion & micro-interactions** — hiệu ứng chuyển động trên màn du khách M01/M02, chỉ ở frontend ([gói 006](specs/006-visitor-motion/), `CHG-MOTION-2026-11-24-01`, priority Could: ✅ 58/59 task; còn T055 chờ 3 ảnh khung phụ).
- **Park Map (Bản đồ VQG Cúc Phương)** — bong bóng bản đồ kéo thả trên màn du khách M01/M02, kết hợp nền Hybrid **OpenFreeMap** toàn Việt Nam khi online + vector tiles **PMTiles** (`MapLibre GL JS`) khu vực Cúc Phương chạy **100% offline** khi mất sóng, hiển thị 15/17 điểm dừng có tọa độ kèm ảnh lưu offline, đánh dấu điểm đã quét/gần nhất khớp theo `checkpointId`, popup Mila hỏi bật GPS cục bộ lần đầu và hướng dẫn bật quyền theo thiết bị ([Spec v1.6](docs/spec/spec-Map.md), priority Could, [gói 015](specs/015-park-map/): ✅ đã merge vào `main` tới v1.6 qua PR #122–#126; kiểm thử thiết bị thật T049 đã xong (`TC-MAP-01..08`), còn đo lại điểm Lighthouse sau PR #126 T048 — xem [validation report](specs/015-park-map/validation-report.md)).
- **Cải tiến trải nghiệm & hiệu năng (`specs/007`–`014`)** — gợi ý tuyến chọn nhiều + nhóm nhãn "Hướng dẫn viên" & loại trừ bắt buộc (`007`, `010`), tìm kiếm tuyến theo tên tuyến/điểm dừng (`008`), cải tiến thẻ tuyến (`009`), nhạc nền & hiệu ứng âm thanh/nút (`011`, `012`), tinh chỉnh giao diện du khách (`013`), tối ưu ảnh tải đầu (`014`).
- **Observability & hiệu năng** — Edge Function `health`, Sentry, Vercel Web Analytics & Speed Insights, định nghĩa SLI/SLO, alert rules, dashboard Grafana và báo cáo hiệu năng ([observability-slo.md](docs/architecture/observability-slo.md), [docs/operations/](docs/operations/)).

**Môi trường cloud (M03 Phase 16):** Đã triển khai Single Vercel Project (<https://cuc-phuong-innovation.vercel.app/>) + Single Supabase Cloud Project theo [CHG-M03-2026-11-05-01](specs/003-m03-operations-content-administration/change-brief-CHG-M03-2026-11-05-01-deployment.md) và [cloud-runbook.md](specs/003-m03-operations-content-administration/cloud-runbook.md) (đã áp **16 migration**, deploy Edge Functions `session-intake`, `admin-accounts`, `translate`, `health`, cấu hình Auth/SMTP và cấp Quản lý đầu tiên).

---

## 2. Chạy thử trên máy

Mục này dành cho chạy và kiểm thử cục bộ trên `localhost`. Tài khoản và mật khẩu dưới đây là dữ liệu giả phục vụ phát triển, không tồn tại trên website Production.

**Yêu cầu môi trường:** **Node.js 24** (`>=24 <25`, khai báo trong `package.json`) và `npm`. Sau khi clone repository:

```bash
npm ci
```

### 2.1 Nhanh nhất (không cần Docker/backend) — Trang quản trị M03 với dữ liệu giả

```bash
npm run dev:fake
```

Mở <http://localhost:5174/admin/login> (đọc cấu hình an toàn từ [.env.fake](.env.fake), bật sẵn Mascot). Mật khẩu chung `Matkhau-thu-123`:

| Tài khoản | Vai trò |
|---|---|
| `reviewer@example.test` | Quản lý (đủ quyền) |
| `staff@example.test` | Nhân viên nội dung |
| `locked@example.test` | Tài khoản bị khóa (để thử lỗi đăng nhập) |

Dữ liệu nằm trong bộ nhớ trình duyệt (tải lại trang là đặt lại). Phần du khách (M01, M02) đọc từ Supabase Data API nên cần stack local ở §2.2 (hoặc chạy bộ E2E ở §2.3, nơi Playwright giả lập API/Storage).

### 2.2 Đầy đủ (M01, M02, M03, AI, Mascot, Park Map) — Stack Supabase local

Cần thêm **Docker Desktop** (đang chạy) và **Supabase CLI**.

```bash
supabase start        # dựng Postgres, Auth, Storage, Edge Functions trong Docker
supabase db reset     # áp 16 migration trong supabase/migrations và nạp supabase/seed.sql
supabase status       # lấy API URL và publishable key local
```

Tạo file `.env.local` ở thư mục gốc (đã được `.gitignore` bỏ qua) theo mẫu [.env.example](.env.example), điền giá trị từ `supabase status`:

```bash
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key local>
VITE_QR_PUBLIC_BASE_URL=http://localhost:5173
VITE_FEATURE_MASCOT=on
```

Khởi chạy ứng dụng:

```bash
npm run dev
```

Mở <http://localhost:5173> (giao diện du khách M01/M02 + Mascot Mila + Park Map) hoặc <http://localhost:5173/admin/login> (giao diện quản trị M03). Seed local tạo sẵn ba tài khoản ở bảng §2.1; tạo và xuất bản điểm dừng, mã QR, tuyến qua giao diện quản trị để xem ngay bên phía du khách. Đổi `VITE_FEATURE_MASCOT=off` nếu muốn chạy không có mascot Mila.

> **Lưu ý an toàn:** Không trỏ môi trường local tới Supabase Cloud. Các thao tác `supabase link`, `db push`, deploy Edge Function lên cloud chỉ do người vận hành cloud thực hiện theo [cloud-runbook.md](specs/003-m03-operations-content-administration/cloud-runbook.md); không seed và không reset trên cloud.

### 2.3 Lệnh kiểm tra (CI, E2E, pgTAP)

| Lệnh | Mục đích |
|---|---|
| `npm run ci` | Chạy đủ 4 cổng: `typecheck` (`tsc -b --noEmit`), `lint` token (cấm màu/px viết tay ngoài `tokens.css`), `test` (Vitest unit/component), `build` (Vite production PWA) |
| `npm run e2e` | E2E Playwright dùng bản build `preview:e2e` ([.env.e2e](.env.e2e)) với dữ liệu giả — gồm 5 project: `m03`, `m01`, `m02`, `m02-cam-evil`, `park-map`. Lần đầu cài trình duyệt bằng `npx playwright install chromium`; nếu máy bị quá tải thêm `-- --workers=2` |
| `npx playwright test --project=park-map` | Chạy riêng bộ E2E của Bản đồ VQG Cúc Phương (Park Map) |
| `PW_LOCAL_STACK=1 npx playwright test --project=m03-local-stack --workers=1` | E2E trên stack Supabase local (tương tự cho `m01-local-stack`, `m02-local-stack`; cần đã chạy `supabase start` & `supabase db reset`) |
| `supabase test db` | Chạy 15 file test pgTAP trong `supabase/tests/` trên stack Supabase local |

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) tự động chạy `verify` (`npm run ci`) và `e2e` cho mọi push và pull request; job `local-stack` (dựng Supabase trong runner, chạy pgTAP, contract và E2E local) chạy khi push vào `main` hoặc kích hoạt thủ công.

---

## 3. Công nghệ

- **Frontend & PWA:** React 19 + TypeScript 7 + Vite 8 (`vite-plugin-pwa`, React Router 8 data mode, CSS Modules với design token trong `tokens.css`), Zod cho kiểm tra schema/contract.
- **Offline & Bản đồ:** Dexie / IndexedDB cho gói nội dung offline & phiên thực địa M02; `@zxing/browser` cho quét QR; `qrcode` sinh tem QR; `MapLibre GL JS` + `PMTiles` (OpenFreeMap khi online + bản đồ vector Cúc Phương đóng gói offline).
- **Backend (Supabase):** PostgreSQL (16 migration với RPC, triggers, RLS), Supabase Auth, Supabase Storage, Deno Edge Functions (`admin-accounts`, `session-intake`, `translate`, `health`).
- **Kiểm thử & Quan sát:** Vitest + Testing Library, Playwright (65 file E2E), pgTAP (15 file SQL test), Sentry, Vercel Web Analytics & Speed Insights.

Chi tiết và lý do lựa chọn: [tech-stack.md](docs/architecture/tech-stack.md).

---

## 4. Cấu trúc repository

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/` | **Đặc tả nghiệp vụ** — nguồn sự thật về hành vi và contract (M01, M02, M03, AI, Mascot, Park Map) |
| `docs/function list/`, `docs/architecture/`, `docs/design/`, `docs/mascot/` | Function list, kiến trúc & observability/SLO, design system, bộ thiết kế mascot Mila (dẫn xuất từ spec) |
| `docs/operations/` | Tài liệu vận hành & hiệu năng: runbooks, alert rules, Grafana golden signals, báo cáo hiệu năng |
| `screens/` | Danh mục 18 màn hình, đặc tả từng màn, mockup HTML tĩnh và demo tương tác M03 |
| `data/` | Mô hình dữ liệu S1 → S4, 118 tiêu chí chấp nhận dữ liệu (DAC), review gate, Physical Schema |
| `specs/` | Gói triển khai Spec-Kit đầy đủ (`001`–`006`, `015`: spec, plan, research, tasks, validation report) và các change brief mở rộng (`007`–`014`) |
| `src/app/` | Khung ứng dụng: router, PWA & cập nhật SW, analytics, host mascot Mila (`mascot/`), host bản đồ (`map/`) |
| `src/modules/m01/`, `m02/`, `m03/` | Mã nguồn từng module logic |
| `src/shared/` | UI dùng chung & design token (`ui/`), hiệu ứng (`motion/`), nhạc/âm thanh (`music/`), engine `mascot/`, engine `map/`, `observability/`, cấu hình, Supabase client, contract & IndexedDB (`db/`) |
| `assets/` | Tài nguyên tĩnh dùng chung: `icons/` (SVG/PWA icon), `mascot/` (48 ảnh WebP Mila), `map/` (`cuc-phuong.pmtiles`, glyphs tiếng Việt, `style.json`), `audio/` (nhạc nền) |
| `supabase/` | 16 SQL migration, `seed.sql` local, 4 Edge Functions (`admin-accounts`, `session-intake`, `translate`, `health`), 15 file test pgTAP, script cấp Quản lý đầu tiên |
| `e2e/` | 65 file kiểm thử Playwright cho M01, M02, M03 và Park Map |
| `vercel.json` | Cấu hình rewrite SPA và cache header cho Single Vercel Project |
| `.specify/`, `.claude/skills/` | Constitution (v2.3.0) và bộ skill Spec-Kit |

---

## 5. Bản đồ tài liệu

### A. Đặc tả (nguồn sự thật)
- [Spec M01 — Route Planning & Preparation](docs/spec/spec-M01.md) (v3.8)
- [Spec M02 — Field Quest Experience](docs/spec/spec-M02.md) (v3.8)
- [Spec M03 — Operations & Content Administration](docs/spec/spec-M03.md) (v3.9)
- [Spec AI Integration — dịch theo yêu cầu cho M03](docs/spec/spec-AI_integration.md) (v1.0)
- [Spec Mascot — Mila đồng hành cùng du khách M01/M02](docs/spec/spec-Mascot.md) (v1.11)
- [Spec Park Map — Bản đồ VQG Cúc Phương cho M01/M02](docs/spec/spec-Map.md) (v1.6)
- [MVP Scope](MVP-Scope.md)

### B. Function list
- [M01](docs/function%20list/function-list-M01.md) · [M02](docs/function%20list/function-list-M02.md) · [M03](docs/function%20list/function-list-M03.md) · [AI](docs/function%20list/function-list-AI.md) · [Mascot](docs/function%20list/function-list-Mascot.md) · [Park Map](docs/function%20list/function-list-Map.md)

### C. Kiến trúc & Vận hành
- [Tổng quan kiến trúc](docs/architecture/README.md) · [Chỉ mục tài liệu V2](docs/README.md)
- [Context diagram](docs/architecture/context-diagram.md) · [Usage flow](docs/architecture/usage-flow.md) · [Sequence diagrams](docs/architecture/sequence-diagrams.md)
- [System configuration](docs/architecture/system-configuration.md) · [Tech stack](docs/architecture/tech-stack.md) · [Environment](docs/architecture/environment.md)
- [Observability & SLO](docs/architecture/observability-slo.md) · [Runbooks](docs/operations/runbooks.md) · [Báo cáo hiệu năng](docs/operations/performance-report-2026-12-08.md)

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
- [Physical Schema](data/06-physical-schema.md) — thiết kế vật lý; đã hiện thực bằng **16 migration** trong `supabase/migrations/` (stack local và Supabase Cloud)

### F. Gói triển khai (Spec-Kit) và tài liệu vận hành
- **Gói Spec-Kit đầy đủ:** [001 — M01](specs/001-m01-route-planning-preparation/) · [002 — M02](specs/002-m02-field-quest-experience/) · [003 — M03](specs/003-m03-operations-content-administration/) · [004 — AI Integration](specs/004-ai-translation/) · [005 — Mascot Mila](specs/005-visitor-mascot/) · [006 — Motion](specs/006-visitor-motion/) · [015 — Park Map](specs/015-park-map/)
- **Change briefs mở rộng:** [007 — Recommend Filters](specs/007-recommend-filters/) · [008 — Catalog Search](specs/008-catalog-search/) · [009 — Route Card](specs/009-route-card/) · [010 — Guide Exclusive](specs/010-guide-exclusive/) · [011 — Background Music](specs/011-background-music/) · [012 — Sound & Button Motion](specs/012-sound-and-button-motion/) · [013 — Visitor UI Polish](specs/013-visitor-ui-polish/) · [014 — Perf Images](specs/014-perf-images/)
- Mỗi gói tính năng chính đều có `validation-report.md` ghi lệnh đã chạy thật và phần `NOT RUN`.
- **Tổng hợp kiểm thử & truy vết toàn hệ thống:** [Ma trận Truy vết (Traceability Matrix)](docs/traceability-matrix.md) · [Báo cáo Kiểm thử & Thẩm định](docs/test-report.md) · [Ma trận AC & Nhật ký Bug (Excel)](docs/test-cases-and-bug-log.xlsx)
- **Quy trình AI-native & Kiểm duyệt con người:** [AI Usage Log](docs/ai-usage-log.md) · [AGENTS.md](AGENTS.md) · [Constitution v2.3.0](.specify/memory/constitution.md)
- [Cloud Runbook (T203–T209)](specs/003-m03-operations-content-administration/cloud-runbook.md) · [Hướng dẫn sử dụng Cúc Phương Quest (PDF)](Hướng%20dẫn%20sử%20dụng%20Cúc%20Phương%20Quest.pdf)

---

## 6. Quy tắc làm việc

1. **Spec trước.** Thay đổi hành vi hay contract thì sửa spec trước, rồi mới đồng bộ tài liệu dẫn xuất và code. Không tự thêm requirement.
2. **Quy tắc repo:** [AGENTS.md](AGENTS.md) (chính), [CLAUDE.md](CLAUDE.md) (frontend: token, icon từ `assets/icons/`), [constitution](.specify/memory/constitution.md) 2.3.0.
3. **Code** chỉ trong phạm vi change brief và plan đã duyệt. Thao tác trên cloud chỉ do người vận hành cloud chạy, theo change brief triển khai.
4. **Git:** mỗi phase hoặc user story một branch, pull request vào `main`.
5. **Không** commit secret, `.env.local` hay dữ liệu cá nhân thật của người dùng.

Lịch sử rebaseline tài liệu V2 (P0–P11): [M03 Documentation Refactor Runbook v2](M03_Documentation_Refactor_Runbook_v2.md).
