# Nhật ký Sử dụng AI, Luồng Spec-Kit & Kiểm duyệt Con người (AI Usage Log) — Cúc Phương Quest

| Thuộc tính | Giá trị |
|---|---|
| **Dự án** | Cúc Phương Quest (`Refactor-Cuc-Phuong`) |
| **Giai đoạn ghi nhận** | 26/10/2026 – 22/12/2026 (toàn bộ vòng đời từ `Initial commit c22954b` tới merge PR `#132` trên `main`) |
| **Quy mô lịch sử Git** | **390 commit** trên `main` (**259** commit nội dung `--no-merges` + **131** merge commit, gồm **114 PR merge** `#1`–`#132` và **17** branch-sync merge; **140** mốc đầu-nhánh trên `main`) |
| **Quy tắc điều phối AI** | [AGENTS.md](../AGENTS.md) · [CLAUDE.md](../CLAUDE.md) · [Constitution v2.3.0](../.specify/memory/constitution.md) · [M03 Runbook v2](../M03_Documentation_Refactor_Runbook_v2.md) |
| **Chuỗi Spec-Kit & Change Brief** | [specs/001](../specs/001-m01-route-planning-preparation/) – [015](../specs/015-park-map/) (**7** gói Spec-Kit đầy đủ + **8** gói thay đổi gọn) · **25 Change Brief (`CHG-*`)** |

Tài liệu này công khai trung thực và **đầy đủ toàn bộ** quá trình sử dụng AI của nhóm từ ngày khởi tạo rebaseline V2 đến mốc hoàn thiện Stage 1; đồng thời trình bày chi tiết: (1) kiến trúc quản trị AI và **luồng Spec-Kit chặt chẽ**, (2) **quy trình quản trị thay đổi, review đầu ra AI và duyệt Pull Request**, (3) **cấu trúc tổng quát của các Key Prompts**, và (4) **nhật ký đầy đủ 100% toàn bộ 140 mốc trên `main` (114/114 PR merge)** cùng các bằng chứng can thiệp **Human-in-the-Loop** truy vết trực tiếp được trên Git.

---

## 1. Công cụ AI sử dụng, Thống kê toàn dự án & Kiến trúc Quản trị AI

### 1.1 Công khai các công cụ & mô hình AI (Thống kê đến merge PR `#132`)

| Công cụ / Mô hình | Vai trò sử dụng trong dự án | Dấu vết truy vết trong repo |
|---|---|---|
| **Claude Code** *(Claude Opus 5.5, Sonnet 5.5, Haiku 5.5)* | Rebaseline bộ tài liệu V2, vận hành luồng Spec-Kit (`specify → clarify → checklist → plan → tasks → analyze → implement → converge`), sinh code TypeScript/React/SQL/pgTAP/Playwright theo TDD, chạy benchmark & kiểm định observability/hiệu năng, tinh chỉnh UI/UX sau từng đợt test thiết bị thật. | Ghi nhận công khai qua trailer `Co-Authored-By` trên **221/259 commit nội dung** (`209` Opus 5.5, `8` Sonnet 5.5, `4` Haiku 5.5; cộng `4` merge commit đồng bộ nhánh mang trailer Opus → tổng `225` trailer trên toàn lịch sử Git) và 7 file `validation-report.md`. |
| **Antigravity (Google DeepMind / Gemini)** | Hỗ trợ các phiên rà soát tổng thể, hoàn thiện gói bàn giao Stage 1 đối chiếu rubric, đồng bộ toàn bộ hệ thống `README.md`, lập [docs/traceability-matrix.md](traceability-matrix.md), [docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx), [docs/test-report.md](test-report.md), vá `BUG-028` (`e239484`) và chuẩn hóa đầy đủ [docs/ai-usage-log.md](ai-usage-log.md). | Phiên hoàn thiện Stage 1 (`6fb0c09`, `e239484`, `22cc8ba` ngày 20/12/2026) và phiên bổ sung nhật ký đầy đủ (`7a7d213`, PR `#129`, 21/12/2026). |
| **Commit không gắn `Co-Authored-By`** *(38/259 commit nội dung)* | Gồm: giai đoạn đầu rebaseline V2 (26–28/10) khi quy trình tự động gắn trailer chưa tối ưu, một số commit chỉnh tay/tài liệu (`b1ed7bc`, `ac156f4`, `8342f2c`), các phiên Observability/Park Map v1.2–v1.6 (`1ee3718`, `90241cb`–`2f8a8e8`), 3 commit Stage 1 (`6fb0c09`–`22cc8ba`) 7 commit đóng gói 21–22/12 (`7a7bcc4`, `7a7d213`, `801a3b8`–`0d9f729`) và commit UI của PR `#131` (`1d75b9a`). | Được liệt kê đầy đủ trong **Phần 5** (`Không gắn trailer` / `Antigravity` / `Thủ công`) — không gán ghép mô hình khi Git không có trailer. |
| **Gemini API (`gemini-3.5-flash-lite`)** *(Runtime trong sản phẩm)* | **Không phải công cụ sinh code** — là dịch vụ dịch thuật chạy phía server trong Edge Function `translate` phục vụ nút dịch `→` (VI → EN theo yêu cầu) của quản trị viên M03. | [spec-AI_integration.md](spec/spec-AI_integration.md), `supabase/functions/translate/`, [specs/004/validation-report.md](../specs/004-ai-translation/validation-report.md). |

### 1.2 Bốn lớp hàng rào kiểm soát AI (AI Governance Guardrails)

Để chặn hiện tượng AI tự suy diễn yêu cầu, làm lệch ranh giới module hoặc tác động ngoài ý muốn lên môi trường Production, nhóm duy trì 4 lớp hàng rào cứng xuyên suốt dự án:

1. **Hiến pháp & Luật repo ([AGENTS.md](../AGENTS.md), [CLAUDE.md](../CLAUDE.md), [Constitution v2.3.0](../.specify/memory/constitution.md)):**
   - Khóa cứng **6 tài liệu `docs/spec/*.md`** là nguồn sự thật duy nhất (Spec-First); khi thiếu dữ liệu thực địa (như tọa độ điểm dừng trong VQG Cúc Phương), AI buộc phải ghi `[NEEDS CLARIFICATION: ...]` thay vì tự đoán.
   - Mọi thay đổi nguyên tắc đều đi qua bản nâng cấp Hiến pháp có `SYNC IMPACT REPORT` tường minh qua **6 mốc**: `1.1.0 → 2.0.0` (Rebaseline V2) `→ 2.0.1 → 2.0.2` (cập nhật trạng thái data/screen) `→ 2.1.0` (AI Translation) `→ 2.2.0` (Mascot Mila) `→ 2.3.0` (Park Map offline + ngoại lệ GPS cục bộ).
   - Tách cứng môi trường: agent chỉ được chạy trên stack Supabase local; mọi thao tác `supabase link`, `db push`, deploy Edge Function, đặt secret và cấu hình Vercel cloud chỉ do người vận hành cloud / chủ dự án trực tiếp thực hiện.
2. **Cơ chế Change Brief duyệt trước khi làm (`change-brief-CHG-*.md`):** Mọi năng lực mới hoặc chỉnh sửa hành vi đều có hồ sơ *Current → New*, *Phạm vi file được phép*, *Explicit non-goals* và trạng thái `APPROVED` trước khi AI đụng vào code.
3. **Luồng Spec-Kit chặt chẽ có cổng dừng:** Trình bày chi tiết ở **Phần 2** (`H0–H3` → `P0–P11` / `I1–I5` → `§13 implement & converge`).
4. **Cổng kiểm thử tự động chống AI "trôi chuẩn" (Automated Guardrails trong CI):**
   - `tokens.lint.test.ts` (**888 kiểm tra**): tự động fail CI nếu AI hard-code mã màu hex hay kích thước `px` ngoài `tokens.css`.
   - `no-presence-words.spec.ts`: tự động chặn lời thoại ngụ ý "đang có mặt tại chỗ / GPS check-in" trái nguyên tắc QR-only (`SC-M02-013`, `BR-MAS-04`).
   - `noDataEffect.test.ts`: tự động chặn nếu code Park Map/GPS gọi ghi Dexie/localStorage/Supabase hay gửi tọa độ ra mạng.
   - `sqlCatalog.test.ts`: bắt buộc 87 thông báo lỗi M03 và 34 nhãn trường trong Postgres `app.message_template` / `app.field_label_base` khớp từng ký tự với TypeScript và `spec-M03 §5.6`.
   - `architecture.test.ts` (M01/M02/M03/Mascot/Motion/Music): khóa cứng ranh giới import giữa các module trong modular monolith.

---

## 2. Luồng Spec-Kit Chặt chẽ (Strict SDD Pipeline & Execution Gates)

Dự án không dùng Spec-Kit như công cụ sinh code tự do mà đóng gói thành một **quy trình Spec-Driven Development (SDD) nhiều lớp khóa cứng**, được thể chế hóa trong [M03_Documentation_Refactor_Runbook_v2.md](../M03_Documentation_Refactor_Runbook_v2.md) (§0, §6.5, §8, §13), [.specify/workflows/speckit/workflow.yml](../.specify/workflows/speckit/workflow.yml) và bộ **11 skill** trong `.claude/skills/` (`10` skill `speckit-*` + `frontend-design`).

```mermaid
flowchart TD
    H["H0-H3 Preflight: Approved Change Brief + Git baseline + Python 3.10+"] --> RES["Path Resolver: set SPECIFY_FEATURE_DIRECTORY + check_prerequisites.py"]
    RES --> L1["Layer 1: Canonical Spec (docs/spec/*.md)"]
    L1 --> L2["Layer 2: Derived Docs (MVP, Function, Arch, Screen, Data S1-S4-DAC-Physical)"]
    L2 --> I1["P10 / I1: speckit-clarify + Canonical Authority Guard"]
    I1 -->|"Business/Contract gap"| L1
    I1 --> I2["P10 / I2: speckit-checklist (requirements-quality & br-test-coverage)"]
    I2 --> G1{"Gate: review-spec (Human Approve)"}
    G1 -->|"Reject"| I1
    G1 -->|"Approve"| I3["P10 / I3: speckit-plan (plan, research, data-model, contracts, quickstart)"]
    I3 --> G2{"Gate: review-plan (Human Approve)"}
    G2 -->|"Reject"| I3
    G2 -->|"Approve"| I4["P10 / I4: speckit-tasks (ordered User Stories + TDD test tasks)"]
    I4 --> I5["P10 / I5: speckit-analyze (read-only cross-check + contracts/DAC matrix)"]
    I5 -->|"CRITICAL/HIGH finding"| I3
    I5 --> P11["P10 DoD (12 criteria READY) + P11 Repo-wide Audit"]
    P11 --> IMP["Sec 13: speckit-implement (TDD fail-first, frontend-design, local stack)"]
    IMP --> CONV["Optional: speckit-converge (APPEND-ONLY Convergence phase in tasks.md)"]
    CONV -->|"Appended tasks"| IMP
    IMP --> VAL["validation-report.md (PASS / NOT RUN / BLOCKED evidence)"]
```

### 2.1 Preflight & Khóa đường dẫn trước mọi skill (`H0–H3` + Path Resolver)

- Trước khi bước vào `P0` hay gọi bất kỳ skill Spec-Kit nào, agent bắt buộc chạy cổng **H0–H3** (Runbook §0): kiểm tra Change Brief đã `APPROVED`, chụp `git branch`/`HEAD`/`git status --short` (không đụng file untracked/worktree của người dùng), và xác minh trình thông dịch Python 3.10+ portable.
- Trước mỗi lệnh Spec-Kit ghi file, bắt buộc đặt biến `SPECIFY_FEATURE_DIRECTORY` cho đúng package (`001`..`015`) và chạy `.specify/scripts/python/check_prerequisites.py --json --paths-only` để xác nhận chính xác 4 đường dẫn đích (`FEATURE_DIR`, `FEATURE_SPEC`, `IMPL_PLAN`, `TASKS`). **Cấm dựa vào tên branch Git để đoán package** — loại bỏ rủi ro AI ghi đè nhầm sang module khác.

### 2.2 Phân tầng thẩm quyền 3 lớp & Canonical Authority Guard (`I1 speckit-clarify`)

- **Layer 1 (Canonical Specifications):** 6 file trong `docs/spec/` — thẩm quyền duy nhất về hành vi và contract.
- **Layer 2 (Derived Specifications):** `MVP-Scope.md`, `docs/function list/`, `docs/architecture/`, `screens/`, `data/` (`S1 Entity Dictionary → S2 CRUD Matrix → S3 ERD → S4 Logical Model → DAC → Review Gate → Physical Schema`).
- **Layer 3 (Implementation Documentation):** Các package `specs/0xx/`.
- **Canonical Authority Guard (Runbook §6.5.3):** Dù skill `speckit-clarify` có khả năng ghi câu trả lời trực tiếp vào `specs/0xx/spec.md`, quy trình cấm biến Layer 3 thành nguồn sự thật:
  1. Mọi câu hỏi phát sinh được phân loại thành *business behavior / product acceptance / cross-module contract* vs *technical-only*.
  2. Với 3 nhóm đầu, agent **dừng integration**, trình chủ dự án phê duyệt, cập nhật **Layer 1 (`docs/spec/`) trước**, đồng bộ Layer 2 rồi mới ghi xuống Layer 3 kèm tham chiếu quyết định canonical.
  3. Cấm âm thầm "promote" nội dung AI tự viết ở Layer 3 lên Layer 1. Nếu phát hiện ghi sớm trước khi qua guard, package bị đánh dấu `BLOCKED`.

### 2.3 Năm cổng Spec-Kit bắt buộc (`P10: I1 → I5`) & Hard Gates

Trước khi viết dòng code đầu tiên của một gói Spec-Kit đầy đủ, mọi gói phải vượt qua tuần tự 5 cổng và 2 hard gate (`review-spec`, `review-plan` cấu hình `on_reject: abort` trong [workflow.yml](../.specify/workflows/speckit/workflow.yml)):

| Cổng | Skill thực thi | Nhiệm vụ & Artifact tạo ra | Điều kiện PASS bắt buộc |
|---|---|---|---|
| **I1 — Clarification** | `/speckit-clarify` | Quét ambiguity trong `specs/0xx/spec.md`; hỏi câu hỏi nhắm đích; áp dụng Canonical Authority Guard. | Không còn ambiguity chặn; mọi quyết định nghiệp vụ đã ghi ở `docs/spec/` trước khi xuống Layer 3. |
| **I2 — Spec Quality** | `/speckit-checklist` | Sinh bộ checklist `checklists/requirements-quality.md` và `checklists/br-test-coverage.md` (completeness, clarity, traceability, edge cases). | Con người rà soát có bằng chứng; dấu `[x]` chỉ là phê duyệt chất lượng đặc tả, **không phải** dấu hiệu đã xong code. |
| **I3 — Planning** | `/speckit-plan` | Sinh và controlled-merge `plan.md`, `research.md` (Phase 0), `data-model.md`, toàn bộ `contracts/*.md`, `quickstart.md` (Phase 1); giữ nguyên nội dung đúng đã có. | Qua Constitution pre/post gates; đóng hết `[NEEDS CLARIFICATION]`; chủ dự án duyệt gate `review-plan`. |
| **I4 — Task Breakdown** | `/speckit-tasks` | Sinh `tasks.md` phân rã theo User Story và thứ tự phụ thuộc (`Setup → Foundational → US1..USn → Polish → Integration`), yêu cầu tường minh task unit/contract/pgTAP/E2E test. | Đủ độ phủ requirement và kiểm thử; **tuyệt đối không chạy code** trong pha tài liệu. |
| **I5 — Cross-Analysis** | `/speckit-analyze` | Quét **read-only** độ nhất quán `spec ↔ plan ↔ tasks ↔ constitution`, bổ sung ma trận `contracts ↔ DAC` và tương thích producer↔consumer liên module. | Không còn finding `CRITICAL`/`HIGH`; đóng hết lỗi ở file sở hữu nguồn rồi chạy lại đến khi package đạt **`READY`** (đủ 12 tiêu chí P10 DoD) và vượt **P11 Repo-wide Audit**. |

### 2.4 Cấm lẫn pha Tài liệu & pha Code + Kỷ luật Thực thi (`§13`)

- **Tách pha tuyệt đối:** Trong `P0–P11`, hai skill `speckit-implement` và `speckit-converge` bị **cấm tuyệt đối** (`DO NOT USE`, Runbook §8). Chỉ sau khi `P10` & `P11` `PASS` (Phụ lục E) và có Change Brief mở phạm vi code, quy trình mới chuyển sang **§13**:
  - **`/speckit-implement`:** Thực thi từng phase của `tasks.md` theo đúng thứ tự phụ thuộc liên module (M03 Phase 1–2 dựng shared tooling/contracts trước → M01 trước M02 → Giai đoạn A frontend/mock TDD viết test fail trước khi code chạy song song Giai đoạn B backend Supabase local → Tích hợp thật local-stack → Phase 16 Cloud qua runbook riêng). Mọi giao diện bắt buộc dùng skill `frontend-design` và đọc token từ [design-system.md](design/design-system.md).
  - **`/speckit-converge`:** Dùng sau `speckit-implement` khi cần đối chiếu codebase hiện hành với `spec.md`/`plan.md`/`tasks.md`. Tuân thủ kỷ luật **APPEND-ONLY**: không sửa `spec.md`/`plan.md`, không sửa code trực tiếp, không đánh lại số task cũ — chỉ nối thêm mục `## Phase N: Convergence` vào cuối `tasks.md` để `speckit-implement` xử lý tiếp.
- **Giao thức trạng thái chống ảo giác (Anti-Hallucination Protocol, Runbook §0.1):** Mọi báo cáo và `validation-report.md` dùng thống nhất 5 trạng thái (`PASS` / `BLOCKED` / `NOT RUN` / `NOT APPLICABLE` / `NEEDS HUMAN DECISION`). File Markdown được sinh ra **không bao giờ** tự chứng minh cổng đã `PASS`; mọi kiểm chứng chưa chạy (như test trên thiết bị thật hoặc chưa cài Deno) bắt buộc ghi `NOT RUN`; bằng chứng lịch sử không được tái sử dụng làm `PASS` cho baseline mới.

### 2.5 Phân tầng áp dụng Spec-Kit thực tế trên toàn bộ 15 gói (`specs/001`–`015`)

Nhóm không áp dụng máy móc một cỡ cho mọi việc mà phân tầng rõ theo rủi ro kiến trúc:

| Nhóm gói | Danh sách | Bộ artifact bắt buộc | Vai trò |
|---|---|---|---|
| **7 gói Spec-Kit đầy đủ** | `001` (M01), `002` (M02), `003` (M03), `004` (AI Translation), `005` (Mascot Mila), `006` (Visitor Motion), `015` (Park Map) | `spec.md`, `plan.md`, `research.md`, `tasks.md`, `validation-report.md` (các gói `001`–`006` có đủ `data-model.md`, `contracts/*.md`, `quickstart.md`, `checklists/*`; gói `003`–`006`, `015` kèm `change-brief-CHG-*.md`) | Dành cho 3 module lõi và 4 năng lực mở rộng lớn có ảnh hưởng kiến trúc/PWA/offline/Edge Function. |
| **8 gói thay đổi gọn** | `007` (Recommend filters), `008` (Catalog search), `009` (Route card), `010` (Guide exclusive), `011` (Background music), `012` (Sound & button motion), `013` (Visitor UI polish), `014` (Perf images) | `change-brief-CHG-*.md` chuẩn hóa (riêng `007` kèm `tasks.md` do có DB migration #15) | Dành cho tinh chỉnh trải nghiệm/hiệu năng phạm vi hẹp nhưng vẫn khóa chặt *Current → New*, *Allowed files*, *Explicit non-goals* và *Validation gates*. |

---

## 3. Quy trình Quản trị Thay đổi, Review Đầu ra AI & Duyệt Pull Request

```mermaid
flowchart LR
    REQ["Nhu cầu / Feedback thiết bị thật / Bug"] --> CB["Soạn Change Brief CHG-* (Current → New, File Scope, Non-goals)"]
    CB --> APP{"Chủ dự án duyệt APPROVED"}
    APP -->|"Chưa đạt"| CB
    APP -->|"APPROVED"| DEV["Tạo nhánh riêng + Chạy Spec-Kit / TDD"]
    DEV --> REV["Con người review: Spec/Diff + Visual/Phone + Local/Vercel Preview"]
    REV -->|"Chưa đạt / Lệch spec"| DEV
    REV --> CI["Mở PR → GitHub Actions CI: verify (npm run ci) + e2e"]
    CI -->|"Fail"| DEV
    CI --> XREV{"Cross-review & Merge PR (MckhueVanPhuc ↔ NTD138)"}
    XREV --> MAIN["Push main → CI job local-stack (pgTAP + local E2E)"]
    MAIN --> CLOUD["Cloud Operator / Chủ dự án deploy Cloud & re-check Production"]
```

### 3.1 Quy trình Quản trị Thay đổi (Change Management) & Danh mục đủ 25/25 Change Brief (`CHG-*`)

Mọi thay đổi vượt quá một bản vá nhỏ đều đi qua **Change Brief** có mã định danh `CHG-<DOMAIN>-YYYY-MM-DD-NN`, chốt rõ 4 cam kết trước khi code: *(1) nguồn canonical*, *(2) bảng Current → New*, *(3) danh sách file được phép chạm*, và *(4) Explicit non-goals*. Toàn bộ **25/25 Change Brief** đã duyệt trong dự án:

| # | Mã Change Brief | Ngày duyệt | Người duyệt | Phạm vi & Tác động chính | Hồ sơ gốc |
|---|---|---|---|---|---|
| 1 | `CHG-M03-2026-10-30-01` | 30/10 | `MckhueVanPhuc` | Mở phạm vi backend M03 **chỉ trên stack Supabase local** (migrations, RPC, Edge Functions, pgTAP, CI `local-stack`). | [003/backend](../specs/003-m03-operations-content-administration/change-brief-CHG-M03-2026-10-30-01-backend.md) |
| 2 | `CHG-AI-2026-11-03-01` | 03/11 | `MckhueVanPhuc` | Thêm năng lực dịch `→` (VI → EN theo yêu cầu) cho 14 trường song ngữ M03, Edge Function `translate`, Constitution v2.1.0. | [004/ai](../specs/004-ai-translation/change-brief-CHG-AI-2026-11-03-01.md) |
| 3 | `CHG-M03-2026-11-05-01` | 05/11 | `MckhueVanPhuc` | Mở phạm vi Cloud (Phase 16: `vercel.json`, `cloud-runbook.md`, phân tách quyền Chủ dự án & Cloud Operator). | [003/deployment](../specs/003-m03-operations-content-administration/change-brief-CHG-M03-2026-11-05-01-deployment.md) |
| 4 | `CHG-M03-2026-11-10-01` | 10/11 | `MckhueVanPhuc` *(qua merge PR #49)* | Đổi tem QR in tên tiếng Việt điểm tham quan, bỏ nút "In lại", ẩn mục đã thu hồi. | [003/qr-label](../specs/003-m03-operations-content-administration/change-brief-CHG-M03-2026-11-10-01-qr-label.md) |
| 5 | `CHG-MASCOT-2026-11-21-01` | 21/11 | Chủ dự án | Khởi tạo Mascot Mila (`spec-Mascot` v1.0, Constitution v2.2.0, gói `005` chỉ frontend). | [005/mascot-01](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-21-01.md) |
| 6 | `CHG-MASCOT-2026-11-22-02` | 22/11 | Chủ dự án | Nâng `spec-Mascot` v1.0 → v1.1: chạm theo ngữ cảnh, mốc tiến trình, bong bóng giấy dã ngoại, chuyển động tự động. | [005/mascot-02](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-22-02.md) |
| 7 | `CHG-MASCOT-2026-11-23-03` | 23/11 | Chủ dự án | Nâng `spec-Mascot` v1.1 → v1.2 + sửa 1 dòng `spec-M02`: bỏ trùng lặp giữa toast và lời Mila xác nhận lượt quét. | [005/mascot-03](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-23-03.md) |
| 8 | `CHG-MASCOT-2026-11-23-04` | 23/11 | Chủ dự án | Nâng `spec-Mascot` v1.2 → v1.3: lớp phủ giới thiệu Mila, đầu màn danh mục, dời công tắc chuyển động sang màn Tài nguyên. | [005/mascot-04](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-23-04.md) |
| 9 | `CHG-MOTION-2026-11-24-01` | 24/11 | Chủ dự án | Nâng `spec-Mascot` v1.4 + gói `006` Motion & micro-interactions 3 tầng (T1/T2/T3) không cài thư viện ngoài. | [006/motion-01](../specs/006-visitor-motion/change-brief-CHG-MOTION-2026-11-24-01.md) |
| 10 | `CHG-MASCOT-2026-11-24-05` | 24/11 | Chủ dự án | Nâng `spec-Mascot` v1.4 → v1.5: Mila động hơn, lời thoại giữ 15 s, đứng ở Gợi ý tuyến, phương án E màn kết quả. | [005/mascot-05](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-24-05.md) |
| 11 | `CHG-MASCOT-2026-11-25-06` | 25/11 | Chủ dự án | Nâng `spec-Mascot` v1.6 & `spec-M02` v3.4 sau test Production: câu chạm riêng mỗi màn, cho kết thúc chuyến bất cứ lúc nào. | [005/mascot-06](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-25-06.md) |
| 12 | `CHG-MASCOT-2026-11-27-07` | 27/11 | Chủ dự án | Nâng `spec-Mascot` v1.7 & `spec-M02` v3.5: thẻ "Tuyến đang đi", điểm tiếp theo, hàng đã quét bấm được, loại từ cấm "đến nơi". | [005/mascot-07](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-27-07.md) |
| 13 | `CHG-MASCOT-2026-11-27-08` | 27/11 | Chủ dự án | Nâng `spec-Mascot` v1.8: scanner có nút VI/EN (`BUG-020`), hướng dẫn bật camera, ưu tiên nút Kết thúc khi quét đủ. | [005/mascot-08](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-27-08.md) |
| 14 | `CHG-MASCOT-2026-11-27-09` | 27/11 | Chủ dự án | Nâng `spec-Mascot` v1.9: gộp thẻ lỗi không xem được nội dung/không tra được mã (`BUG-028`), bác bỏ `BUG-031`. | [005/mascot-09](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-27-09.md) |
| 15 | `CHG-MASCOT-2026-11-28-10` | 28/11 | Chủ dự án | Nâng `spec-M02` v3.6 & `spec-Mascot` v1.10: thiết kế lại toàn bộ màn Kết thúc chuyến (`SCR-M02-003`, M02-43/44/48). | [005/mascot-10](../specs/005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-28-10.md) |
| 16 | `CHG-REC-2026-11-28-01` | 28/11 | Chủ dự án | Nâng `spec-M01` v3.3, `spec-M03` v3.8, `spec-Mascot` v1.11: gợi ý chọn nhiều, thêm `guideTags`, đổi `Đi theo đoàn` + migration #15. | [007/rec-01](../specs/007-recommend-filters/change-brief-CHG-REC-2026-11-28-01.md) |
| 17 | `CHG-SEARCH-2026-11-30-01` | 30/11 | Chủ dự án | Nâng `spec-M01` v3.4: tìm kiếm tuyến theo tên tuyến hoặc tên điểm dừng (`FR-M01-015`, không đổi DB/contract). | [008/search-01](../specs/008-catalog-search/change-brief-CHG-SEARCH-2026-11-30-01.md) |
| 18 | `CHG-CARD-2026-11-30-01` | 30/11 | Chủ dự án | Nâng `spec-M01` v3.5: tối ưu thẻ tuyến (thời lượng gọn `1h45'`, chip hướng dẫn viên, CTA "Xem chi tiết ›"). | [009/card-01](../specs/009-route-card/change-brief-CHG-CARD-2026-11-30-01.md) |
| 19 | `CHG-GUIDE-2026-11-30-02` | 30/11 | Chủ dự án | Nâng `spec-M03` v3.9 & `spec-M01` v3.6: sửa lỗi nghiệp vụ an toàn — "Bắt buộc có hướng dẫn viên" loại trừ "Tự tham quan" + migration #16. | [010/guide-02](../specs/010-guide-exclusive/change-brief-CHG-GUIDE-2026-11-30-02.md) |
| 20 | `CHG-MUSIC-2026-12-07-01` | 07/12 | Chủ dự án | Nâng `spec-M01` v3.7 & `spec-M02` v3.7: nhạc nền Web Audio trên M01/M02, công tắc ở Cài đặt (`FR-M01-016`). | [011/music-01](../specs/011-background-music/change-brief-CHG-MUSIC-2026-12-07-01.md) |
| 21 | `CHG-AUDIO-2026-12-07-02` | 07/12 | Chủ dự án | Nâng `spec-M01` v3.8 & `spec-M02` v3.8: âm lượng nhạc nền (`0.85 → 0.67` theo D11 sau test loa thật), SFX + hiệu ứng nút T3. | [012/audio-02](../specs/012-sound-and-button-motion/change-brief-CHG-AUDIO-2026-12-07-02.md) |
| 22 | `CHG-UI-2026-12-08-01` | 08/12 | Chủ dự án | Tinh chỉnh 5 chi tiết UI du khách sau khi thử trên điện thoại (vị trí hộp thoại, vệt sáng tiến trình, ô cảnh báo an toàn). | [013/ui-01](../specs/013-visitor-ui-polish/change-brief-CHG-UI-2026-12-08-01.md) |
| 23 | `CHG-OBS-2026-12-08-01` | 08/12 | Chủ dự án | Chuẩn hóa Observability & Hiệu năng theo 10/10 tiêu chí DBIZ3 (`health` Edge Function, JSON logger, OTLP, Sentry, SLO, Grafana). | [operations/obs-01](operations/change-brief-CHG-OBS-2026-12-08-01.md) |
| 24 | `CHG-PERF-2026-12-08-01` | 08/12 | Chủ dự án | Tối ưu ảnh WebP logo/favicon/ảnh nền và dọn precache để cải thiện LCP lần tải đầu (chủ dự án chọn giữ nguyên bong bóng Mila). | [014/perf-01](../specs/014-perf-images/change-brief-CHG-PERF-2026-12-08-01.md) |
| 25 | `CHG-MAP-2026-12-11-01` | 11/12 | Chủ dự án | Khởi tạo Bản đồ VQG Cúc Phương offline (`spec-Map` v1.0, Constitution v2.3.0, gói `015` MapLibre + PMTiles + GPS cục bộ). | [015/map-01](../specs/015-park-map/change-brief-CHG-MAP-2026-12-11-01.md) |

### 3.2 Quy trình Con người Review đầu ra AI (4 lớp kiểm duyệt thực tế)

Nhóm không bao giờ chấp nhận đầu ra AI chỉ vì test xanh mà áp dụng 4 vòng kiểm duyệt:

1. **Review đặc tả, mô hình dữ liệu & kế hoạch:** Trước khi code, chủ dự án đối chiếu từng đề xuất của AI với `docs/spec/*.md` và bảng `Human Gate` ([data/05-review.md](../data/05-review.md), các bảng quyết định `D-*` / `DV-*` / `OD-MAP-*`). Khi AI tự thêm UI/rule ngoài spec (như `D-9` ở T071), nhóm từ chối sửa code mà yêu cầu sửa ngược lại `tasks.md`.
2. **Review mã nguồn & kiến trúc (Minimal Diff):** Đọc trực tiếp diff từng file trên GitHub; kiểm tra AI không sửa tràn ra ngoài danh sách *Allowed files* của Change Brief, không trộn test hook vào `dist/`, không lộ secret/biến `VITE_VERCEL_*`, và luôn kèm unit/E2E test khóa lỗi hồi quy.
3. **Review bằng mắt & kiểm thử thực địa trên thiết bị thật:**
   - **Hình ảnh & UI:** Phóng to soi từng khung animation Mila (Đợt 4B từ chối 3/4 ảnh lệch đầu/màu mõm); mở trên điện thoại màn hẹp 320–390 px kiểm tra tràn ngang, đè nút, bottom sheet che pin bản đồ.
   - **Âm thanh & tương tác vật lý:** Thử trực tiếp qua loa điện thoại để chỉnh âm lượng nhạc (`0.85 → 0.67`), tốc độ vệt sáng (`5,2 s → 4 s`), và bổ sung âm thanh "tách" cho 3 nút chính.
   - **Mạng, GPS & Production:** Thử mất sóng thật (chế độ máy bay), quyền camera/GPS trên iOS Safari & Android Chrome, quét QR thật, kiểm tra email SMTP/khôi phục mật khẩu, và đo Google PageSpeed Insights / Sentry / Grafana Cloud trên URL Production thật.
4. **Xử lý khi AI làm lệch hoặc báo sai:** Từ chối merge, phản hồi kèm ảnh chụp màn hình / mô tả lỗi cụ thể; hoặc bác bỏ đề xuất sai thực tế của tester/AI (như bác bỏ `BUG-031`, giữ nguyên thiết kế bong bóng Mila khi tối ưu LCP ở `CHG-PERF-2026-12-08-01`).

### 3.3 Quy trình Nhánh, Cổng CI & Duyệt Pull Request (PR Approval Workflow)

- **Phân nhánh có kỷ luật:** Mọi thay đổi chức năng/tài liệu lớn đi trên nhánh tách biệt theo tiền tố (`feat/*`, `fix/*`, `docs/*`, `refactor/*`, `perf/*`, `ops/*`, `chore/*`, `test/*`). Với các gói lớn nhiều phase (M03, M01, Mascot), nhóm dùng **stacked PR** (mỗi phase 1 branch/PR theo quy tắc `DV-12`/`DV-20`: agent không bao giờ tự merge PR).
- **Cổng CI tự động bắt buộc ([.github/workflows/ci.yml](../.github/workflows/ci.yml)):**
  - *Trên mọi PR (`pull_request`):* Bắt buộc xanh cả 2 job **`verify`** (`npm run ci`: typecheck + ESLint + toàn bộ Vitest unit/contract/guardrail tests) và **`e2e`** (Playwright Chromium mock suites M01/M02/M03/Mascot/Motion/Map).
  - *Khi merge vào `main` (hoặc chạy tay `workflow_dispatch`):* Tự động chạy thêm job **`local-stack`** dựng stack Supabase thật trong runner (`supabase start` → `supabase db reset` → `supabase test db` pgTAP → `supabase functions serve` → contract local M03 → Playwright `m03-local-stack`, `m01-local-stack`, `m02-local-stack`).
- **Quy trình Duyệt PR thực tế của nhóm (Cross-Review & Multi-Environment Verification):**
  Trước khi bấm **Merge** bất kỳ PR nào vào `main`, thành viên nhóm thực hiện đủ 4 bước:
  1. **Đọc diff trực tiếp trên GitHub** (kiểm tra scope file, logic nghiệp vụ, bản dịch VI/EN và cập nhật `validation-report.md`).
  2. **Chờ toàn bộ check CI (`verify` + `e2e`) chuyển xanh** trên PR; nếu fail (kể cả flaky như PR #38 hay PR #109), yêu cầu AI tìm gốc nguyên nhân và sửa dứt điểm trước khi merge.
  3. **Kiểm thử thực tế trên Vercel Preview / môi trường local / điện thoại thật** với các PR chạm giao diện, PWA, âm thanh, camera QR hoặc bản đồ.
  4. **Kiểm tra chéo (Cross-review) giữa hai tài khoản thành viên:** Trên tổng **114 GitHub PR merge** trong lịch sử repo, **`NTD138` (Nguyễn Tuấn Đạt) duyệt & merge 71 PR** và **`MckhueVanPhuc` duyệt & merge 43 PR** (cộng 17 lần merge đồng bộ nhánh cục bộ).
- **Trường hợp commit thẳng vào `main`:** Chỉ áp dụng cho giai đoạn khởi tạo tài liệu V2 (26–30/10, trước khi dựng CI PR), cập nhật PDF hướng dẫn sử dụng, đồng bộ README/tài liệu bàn giao và hotfix nhỏ khẩn cấp đã kiểm chứng trực tiếp (như `405abfc`, `868a022`, `428ca59`, `e239484`).
- **Phân quyền triển khai Cloud:** Agent tuyệt đối chỉ soạn runbook/lệnh ([cloud-runbook.md](../specs/003-m03-operations-content-administration/cloud-runbook.md)); `MckhueVanPhuc` trực tiếp quản trị Vercel Production & merge PR release, còn người vận hành cloud (`NTD138`) trực tiếp chạy `supabase db push`, deploy Edge Function, cấu hình SMTP/Auth và secret trên Supabase Cloud (`D-141`).

---

## 4. Cấu trúc Tổng quát của Key Prompts & 6 Khuôn mẫu Điều phối AI

Thay vì giao đề bài ngắn mở rộng rủi ro AI tự bịa, các Key Prompt của nhóm được thiết kế nhất quán theo **khung 5 thành phần chuẩn**.

### 4.1 Giải phẫu khung chuẩn 5 thành phần của một Key Prompt

```text
[1. NEO NGUỒN SỰ THẬT — Authority Anchors]
Đọc AGENTS.md, CLAUDE.md, constitution.md, docs/spec/<spec-liên-quan>.md và <change-brief / runbook> trước khi làm bất cứ việc gì. Giữ nguyên Layer 1 > Layer 2 > Layer 3; không tự bịa requirement.

[2. MỤC TIÊU & PHẠM VI KHÓA CỨNG — Scoped Objective & Allowed Paths]
Thực hiện đúng phạm vi: <Phase / User Story / Task IDs / Change Brief ID> trên nhánh <branch>.
Chỉ được sửa các đường dẫn: <danh sách path được phép>. Mọi file ngoài phạm vi phát hiện lệch chỉ được ghi nhận, không tự sửa.

[3. RÀNG BUỘC CỨNG & NON-GOALS — Hard Guardrails]
- Nếu thiếu quyết định nghiệp vụ / dữ liệu thực địa → dừng lại và ghi [NEEDS CLARIFICATION: ...].
- Code theo TDD (viết test fail trước khi cài đặt); UI dùng skill frontend-design và 100% token trong design-system.md.
- Không đụng Shared Backend / cloud / secret thật; không commit/push nếu chưa yêu cầu.

[4. CỔNG DỪNG PHÊ DUYỆT — Human Gates]
Dừng lại sau bước <soạn Change Brief / clarify / plan / tasks / mockup> để chủ dự án rà soát và xác nhận trước khi sang bước kế tiếp.

[5. ĐẦU RA & CHỨNG CỨ KIỂM CHỨNG — Verifiable Deliverables]
Chạy <npm run ci / e2e / supabase test db / git diff --check>; ghi rõ lệnh đã chạy, exit code, mục NOT RUN và mọi điểm lệch (D-nn / DV-nn) vào validation-report.md.
```

### 4.2 Sáu khuôn mẫu Key Prompt cốt lõi đã vận hành trong dự án

| # | Nhóm Key Prompt | Cấu trúc vận hành thực tế | Dẫn chứng áp dụng trong repo |
|---|---|---|---|
| **1** | **Prompt Rebaseline & Refactor tài liệu (`P0–P11`)** | Bắt đầu bằng *Read-only first* → chạy `H0–H3` & `check_prerequisites.py` → phân loại thay đổi `C1–C6` → đi tuần tự Layer 1 → Layer 2 → Data (`S1→S2→S3→S4→DAC→Review→Physical`) → `P10` (`I1–I5`) → `P11` audit, tuyệt đối không viết code. | Mẫu gốc lưu tại [M03 Runbook §8.2](../M03_Documentation_Refactor_Runbook_v2.md) (áp dụng ở `4ac4fb1`–`4979d7a`). |
| **2** | **Prompt Đề xuất & Chốt Change Brief (`CHG-*`)** | Mô tả bài toán thực địa / góp ý tester → yêu cầu AI phân tích tác động liên module, chỉ ra rủi ro trùng lặp hoặc xung đột spec, đề xuất phương án `A/B/C` kèm bảng *Current → New*, *Allowed files*, *Non-goals* → **dừng chờ chữ "duyệt"**. | 25 Change Brief (`CHG-M03-*`, `CHG-AI-*`, `CHG-MASCOT-*`, `CHG-REC-*`, `CHG-MAP-*`…). |
| **3** | **Prompt Vận hành chuỗi Spec-Kit (`I1–I5` → `§13`)** | Khóa `SPECIFY_FEATURE_DIRECTORY` → chạy tuần tự `/speckit-clarify` → `/speckit-checklist` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` (dừng sau mỗi cổng) → sau khi `READY`, chạy `/speckit-implement` theo từng Phase/User Story trên branch riêng kèm TDD & `validation-report.md`. | 7 gói đầy đủ `specs/001`–`006`, `015` (PR `#3`–`#37`, `#52`–`#82`, `#120`–`#121`). |
| **4** | **Prompt Tinh chỉnh UI/UX & Media từ thiết bị thật** | Đính kèm ảnh chụp màn hình *Hiện tại vs Mong đợi* hoặc bảng test (`M02-04..48`) + nhận xét trên điện thoại thật → yêu cầu dựng mockup tĩnh/so sánh trước hoặc sửa theo token `design-system.md` + skill `frontend-design` + bổ sung test chống hồi quy. | Đợt Redesign M01/M02 (`PR #44, #47, #50, #51, #59`), 10 đợt Mila (`PR #52–#99`), Audio/UI (`PR #104–#107`), Park Map v1.2–v1.6 (`PR #122–#126`). |
| **5** | **Prompt Vận hành Cloud an toàn (Soạn lệnh, không chạy)** | Yêu cầu AI chỉ tạo `vercel.json`, `cloud-runbook.md` và lệnh kiểm đọc không phá hủy; tuyệt đối không chạy `link`/`db push`/đặt secret; sau khi người vận hành triển khai xong, cung cấp log lỗi/ảnh thực tế để AI viết bản vá + unit test khóa lỗi. | Phase 16 Cloud (`PR #39–#42`, `405abfc`, `159d465`) và Observability Cloud (`PR #111–#119`). |
| **6** | **Prompt Kiểm định Hiệu năng, Audit & Đóng gói bàn giao** | Yêu cầu đối chiếu toàn repo với chuẩn đánh giá (10/10 DBIZ3 Observability hoặc Stage 1 Rubric), chạy lại kiểm thử thực tế, quét link/version/số liệu từ Git gốc, không tự bịa feedback người dùng thật, trả phương án trước khi sửa. | Kiểm định Hiệu năng & PSI (`PR #108–#119`) và Đóng gói Stage 1 (`6fb0c09`, `e239484`, `22cc8ba`). |

---

## 5. Nhật ký Đầy đủ Toàn bộ Dự án (Full Chronological AI Usage Log: 26/10 – 22/12/2026)

Nhật ký dưới đây ghi nhận **100% toàn bộ 140 mốc đầu-nhánh trên `main`** từ `c22954b` đến merge PR `#132`, bao gồm **toàn bộ 97 PR merge trực tiếp vào `main`**, **43 commit trực tiếp trên `main`**, và **17 stacked PR con (`#55, #56, #58, #61–#74`)** nằm trong PR `#52` — tổng đủ **114/114 GitHub PR merge** trong lịch sử Git.

> **Ghi chú về mã bug:** Các Change Brief `CHG-MASCOT-2026-11-27-08/09` (27/11) dùng mã `M02-xx` / `BUG-0xx` của **bảng kiểm thử thực địa M02 nội bộ** tại thời điểm đó (ví dụ `BUG-020`, `BUG-028`, `BUG-031` trong bảng này). Hệ mã `BUG-001`–`BUG-029` trong [docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx) và [docs/test-report.md](test-report.md) là hệ mã tổng hợp riêng của Stage 1; hai hệ mã không trùng nghĩa (ví dụ lỗi scanner thiếu VI/EN là `BUG-020` trong bảng M02 nhưng là `BUG-012` trong Excel).

> **Ghi chú về đánh số PR (`#1`–`#132`):** Trong 132 số thứ tự PR trên GitHub, có **114 PR** tạo merge commit trong lịch sử `main`; **18 số PR trung gian** (`#5–#9`, `#13–#21`, `#53–#54`, `#57`, `#60`) thuộc chuỗi nhánh stacked của M03, M01 và Mascot có commit đã được gộp toàn bộ vào các PR tổng kế tiếp (`#10`, `#22`, `#52`, `#59`) khi rebase/hợp nhất nhánh. Các commit không có trailer `Co-Authored-By` được ghi trung thực là `Không gắn trailer`.

### Chặng 1 — Khởi tạo & Rebaseline Bộ tài liệu V2 (`P0–P11`, 26/10 – 30/10/2026, Mốc #1–#22)

| # | Ngày | PR / SHA | Công cụ AI / Tác giả | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 1 | 26/10 | `c22954b` | Thủ công (`MckhueVanPhuc`) | Khởi tạo repo V2 | Tạo repository `Refactor-Cuc-Phuong`. |
| 2 | 26/10 | `0a4af93` | Không gắn trailer (`giakhuedz2005-tech`) | Khôi phục hạ tầng Spec-Kit | Nạp `.specify/` và cấu hình agent nền cho V2 documentation. |
| 3 | 27/10 | `f173fd8` | Không gắn trailer (`giakhuedz2005-tech`) | Cập nhật cấu hình môi trường | Đồng bộ cấu hình environment phục vụ rebaseline. |
| 4 | 27/10 | **PR #1** (`c669b94`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Rebaseline canonical specs M01/M02/M03 (`3` commit) | Rebaseline `spec-M01/M02/M03`, `MVP-Scope`, function/screen lists, `AGENTS.md` và `constitution.md` v2.0.0; chủ dự án rà soát và merge PR #1. |
| 5 | 28/10 | **PR #2** (`d4b324c`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Rebaseline bộ kiến trúc V2 (`1` commit) | Đồng bộ `docs/architecture/*` (context, usage-flow, sequence, tech-stack, environment, system-config); duyệt PR #2. |
| 6 | 28/10 | `7287a04` | Không gắn trailer (`Nguyen Tuan Dat`) | Chỉnh sửa spec & function list M02/M03 | Cập nhật chi tiết đặc tả và danh mục chức năng M02/M03 sau review. |
| 7 | 28/10 | `3412dc5` | Không gắn trailer (`Nguyen Tuan Dat`) | Mô hình hóa dữ liệu `S1→S4` & `DAC` | Xây dựng 16 canonical entities (`ENT-DATA-017 Revision` thay `CheckpointContent`), CRUD, ERD, Logical Model & 118 DAC. |
| 8 | 28/10 | `c5c063d` | Claude Haiku 5.5 (`MckhueVanPhuc`) | Chốt đồng bộ V2 & Human Gate 1 | Chốt trọn bộ Layer 1–4 đến Physical Schema; đóng **Human Gate 1** ([data/05-review.md](../data/05-review.md) PASS 28/10). |
| 9 | 28/10 | `1c81ec9` | Claude Haiku 5.5 (`MckhueVanPhuc`) | Dựng Claude Code config, Design System & Skills | Bổ sung `CLAUDE.md`, `docs/design/design-system.md` và 11 skill trong `.claude/skills/`. |
| 10 | 28/10 | `f314b24` | Claude Haiku 5.5 (`MckhueVanPhuc`) | Tạo HTML mockup tĩnh 8 màn cốt lõi | Sinh 8 file `screens/html/mockup-SCR-Mxx-nnn.html` bám `design-system.md`. |
| 11 | 28/10 | `b1ed7bc` | Thủ công (`MckhueVanPhuc`) | Chỉnh sửa tài liệu/mockup | Cập nhật bổ sung trực tiếp trên `main`. |
| 12 | 28/10 | `ac156f4` | Thủ công (`MckhueVanPhuc`) | Bổ sung screen mockup | Thêm file mockup màn hình tham chiếu. |
| 13 | 28/10 | `9c104bd` | Claude Haiku 5.5 (`MckhueVanPhuc`) | Bản demo tương tác M03 trên HTML mockup | Tạo demo trực quan dùng `localStorage` để nhóm kiểm chứng luồng M03 trước khi thiết kế Spec-Kit. |
| 14 | 29/10 | `e2a2edd` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Chạy `I1 speckit-clarify` & rà requirements quality | Cập nhật clarifications cho `spec-M01`, `spec-M02`, `spec-M03` theo Canonical Authority Guard. |
| 15 | 29/10 | `be5c9f6` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Đồng bộ Layer 2 Data & Architecture | Cập nhật Physical Schema, DAC và architecture khớp các clarification mới. |
| 16 | 29/10 | `a3f0f3a` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Đồng bộ Function/Screen list & Screen specs | Cập nhật toàn bộ screen specs về trạng thái đồng bộ V2 (bỏ hàng đợi duyệt cũ). |
| 17 | 29/10 | `511438c` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Chạy `I2/I3` cho gói `003` (M03) | Hoàn tất `plan.md`, `research.md`, `data-model.md`, `contracts/` và `requirements-quality.md` M03. |
| 18 | 29/10 | `ed62cc1` | Claude Opus 5.5 (`MckhueVanPhuc`) | Chạy `I2/I3` cho gói `001` (M01) & `002` (M02) | Hoàn tất trọn bộ plan/research/data-model/contracts/quickstart cho M01 và M02. |
| 19 | 30/10 | `039c6ae` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Quyết định `BR-M03-L12`, copy PWA update & mở CI | Chủ dự án duyệt hộp xác nhận rời editor, copy PWA update và cho phép tạo `.github/workflows/ci.yml`. |
| 20 | 30/10 | `dd95294` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Chạy `I4 speckit-tasks` (001/002/003) + dự thảo brief | Sinh toàn bộ `tasks.md` cho M01/M02/M03 và dự thảo `CHG-M03-2026-10-30-01`. |
| 21 | 30/10 | `1b0716f` | Claude Opus 5.5 (`MckhueVanPhuc`) | Chạy `I5 speckit-analyze`, đóng P10/P11, duyệt backend | Đóng toàn bộ findings P10/P11, trace `BR-M03-X04–X07`, chủ dự án ký `APPROVED` `CHG-M03-2026-10-30-01`. |
| 22 | 30/10 | `4979d7a` | Claude Sonnet 5.5 (`MckhueVanPhuc`) | Đồng bộ Runbook v2 & metadata mockup | Khóa mốc kết thúc P0–P11 (Phụ lục E `READY`), chính thức chuyển sang giai đoạn code §13. |

### Chặng 2 — Cài đặt M03 (Giai đoạn A Frontend + Giai đoạn B Backend Local, 01/11 – 02/11/2026, Mốc #23–#26)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 23 | 01/11 | **PR #3** (`8022f11`) | Claude Opus 5.5 & Sonnet 5.5 · Duyệt: `MckhueVanPhuc` | M03 Phase 1–6 (Setup, Foundation, US1–US4) (`7` commit) | Dựng tooling, shared contracts, US1–US4 M03. Chủ dự án chốt **D-1** (chuyển React Router sang data mode), **D-3** (tên file phía server), **D-9** (từ chối hộp xác nhận khóa tài khoản trái `BR-M03-L12`), **D-24/D-25**. |
| 24 | 01/11 | **PR #4** (`afeb18b`) | Claude Opus 5.5 · Duyệt: `NTD138` | M03 Phase 7 US5 Validation feedback (`1` commit) | Cài đặt danh sách xác nhận khép kín, chặn autosave, quét mã thô; chủ dự án duyệt **D-46** (`maxWorkers: 6` ổn định Vitest). |
| 25 | 02/11 | **PR #10** (`990c539`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | M03 Phase 8–12 (US6–US9 + Polish A; gộp commit chuỗi PR `#5–#9`) (`5` commit) | Hoàn tất Đóng/Mở lại, Truth Table QR, Lịch sử/Khôi phục/Audit, Intake/RPT-01/RPT-02 & rà WCAG. Chủ dự án chốt **D-51**, **D-55** (thêm `MSG-CLOSE-NO-ROUTES` sửa spec trước). |
| 26 | 02/11 | **PR #11** (`5d8ef18`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | M03 Giai đoạn B Backend Local (`CHG-M03-2026-10-30-01`) (`12` commit) | Cài 14 SQL migration, RLS, RPC, Edge Functions `admin-accounts` & `session-intake`, 13 file pgTAP (649 test), T199 benchmark. Chủ dự án chốt **D-88**, **D-95**, **D-108**, **D-111**, **D-127** (tối ưu `build_journey`), **D-134** (che key log CI). |

### Chặng 3 — Cài đặt M01 (PWA Offline-first & Chọn tuyến, 02/11 – 03/11/2026, Mốc #27–#29)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 27 | 02/11 | **PR #12** (`299bf85`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | M01 Phase 1 Setup (`1` commit) | Cài Dexie, tách `dist-e2e/` (`DV-01`), cấu hình Workbox precache loại chunk M03 (`DV-02`), manifest không thúc cài app (`DV-03`). |
| 28 | 03/11 | **PR #22** (`50661be`) | Claude Opus 5.5 · Duyệt: `NTD138` | M01 Phase 2–11 (Foundation, US1–US7, Polish & Local Integration; gộp chuỗi PR `#13–#21`) (`13` commit) | Toàn bộ 4 màn du khách M01, gói offline, gợi ý tuyến, PWA update coordinator và `m01-local-stack` E2E. Chủ dự án duyệt copy EN (`DV-13`, `DV-30`, `DV-40`), quy tắc stacked PR (`DV-20`) và sửa 4 điểm sau review PR (`DV-57`). |
| 29 | 03/11 | `60db2eb` | Claude Opus 5.5 (`MckhueVanPhuc`) | Đồng bộ README sau khi hoàn tất M03 & M01 | Cập nhật hệ thống `README.md` theo trạng thái code thực tế. |

### Chặng 4 — Năng lực Dịch AI (`004`) & Cài đặt M02 Thực địa (`002`, 04/11 – 05/11/2026, Mốc #30–#45)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 30 | 04/11 | **PR #23** (`fad8590`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tài liệu AI Translation (`CHG-AI-2026-11-03-01`) (`3` commit) | Tạo `spec-AI_integration.md` v1.0, Constitution v2.1.0, gói Spec-Kit `004`, vá flaky test báo cáo M03. |
| 31 | 04/11 | **PR #24** (`a95fe71`) | Claude Opus 5.5 · Duyệt: `NTD138` | Cài đặt nút dịch `→` & Edge Function `translate` (`1` commit) | Hoàn tất 34 tasks gói `004` + 11 ca E2E. Nhóm chốt **D-1** (tách `translationMessages.ts`) và **D-2** (đổi sang `gemini-3.5-flash-lite` vì bản 2.5 sắp deprecated). |
| 32 | 04/11 | **PR #25** (`7ec04f3`) | Claude Opus 5.5 · Duyệt: `NTD138` | Kiểm chứng T033 trên stack local với khóa Gemini thật (`1` commit) | Xác minh gọi Gemini thật qua Edge Function local và quét `dist/` 0 chuỗi `GEMINI` lọt ra client. |
| 33 | 04/11 | **PR #26** (`1ec9fa9`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 Phase 1–2 Setup & Foundation (`2` commit) | Cài `@zxing/browser`, fixture video `.y4m` giả lập camera quét QR thật, storage M02 & port M01. |
| 34 | 04/11 | **PR #27** (`a4002ca`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US1 Khởi tạo/khôi phục phiên (`2` commit) | Cài US1; ghi nhận chủ dự án duyệt tiêu đề VI/EN màn `SCR-M02-001` (`D-1`). |
| 35 | 04/11 | **PR #28** (`924aad8`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US2 Quét mã & ghi nhận lượt ghé (`3` commit) | Cài scanner QR + check-in; chủ dự án duyệt copy hành trình & sửa đọc qua `storage/readers`. |
| 36 | 04/11 | **PR #29** (`ab36414`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US3 Đọc nội dung QR online/offline (`1` commit) | Cài `selectContentSource` và hiển thị media/text; chốt `D-2` cho điểm `ONLINE_AVAILABLE` khi offline. |
| 37 | 04/11 | **PR #30** (`63375b7`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US4 Quét ngoài hành trình & khu vực đóng (`1` commit) | Xử lý các nhánh `OUT_OF_JOURNEY`, điểm dừng/tuyến tạm đóng đúng truth table M03. |
| 38 | 04/11 | **PR #31** (`d9fdd22`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US5 Kết thúc hoặc bỏ dở chuyến (`2` commit) | Luồng kết thúc/tự động kết thúc 24h; ghi nhận chủ dự án duyệt nhãn nút Kết thúc. |
| 39 | 04/11 | **PR #32** (`aad9ebf`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US6 Khách tự do & đường link `/q/{id}` (`2` commit) | Mở link QR thẳng từ camera điện thoại; sửa lỗi `setState` sau unmount dưới StrictMode (`bcdf3e0`, `D-9`). |
| 40 | 04/11 | **PR #33** (`478c541`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 US7 Đồng bộ phiên ẩn danh (`2` commit) | Hàng đợi `PENDING` → `session-intake` idempotent; chủ dự án duyệt tiêu đề `SCR-M02-004`. |
| 41 | 04/11 | **PR #34** (`c8a579c`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 Phase 10 Polish & WCAG (`1` commit) | Nối PWA busy check đồng bộ (`D-7`), rà WCAG 2.1 AA, tổng hợp bằng chứng. |
| 42 | 04/11 | **PR #35** (`2eaf53d`) | Claude Opus 5.5 · Duyệt: `NTD138` | Vá flaky test `BilingualField` (`1` commit) | Làm deterministic bộ test dịch song ngữ M03 khi CI báo chập chờn. |
| 43 | 04/11 | **PR #36** (`fb66a04`) | Claude Opus 5.5 · Duyệt: `NTD138` | Đồng bộ copy M02 (`S-1`, `S-2`) (`1` commit) | Đồng bộ bảng nhãn và copy đã duyệt ngược về screen spec. |
| 44 | 04/11 | **PR #37** (`8fe25f4`) | Claude Opus 5.5 · Duyệt: `NTD138` | M02 Phase 11 Tích hợp thật `m02-local-stack` (`1` commit) | Chạy E2E V5/V14/V20/V24/V25 trên lookup, Storage & `session-intake` thật (`DV-1..DV-3`). |
| 45 | 05/11 | **PR #38** (`b347078`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hoàn tất M01 V2 & V24 với trang `/q/{id}` (`3` commit) | Đóng `DV-58`/`DV-59`; phát hiện race ghi `languagePreference` trên CI run `41940335653` và sửa dứt điểm trước khi merge. |

### Chặng 5 — Mở phạm vi Cloud, Triển khai Production & Vá lỗi thực tế (05/11 – 11/11/2026, Mốc #46–#63)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 46 | 05/11 | **PR #39** (`34daa6f`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Duyệt Change Brief triển khai (`CHG-M03-2026-11-05-01`) (`2` commit) | Vá lỗi `SyncStatus` hết hạn theo giờ thực 24h (`D-135`) và mở phạm vi cloud T201. |
| 47 | 05/11 | **PR #40** (`21ca50a`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Đồng bộ tài liệu trạng thái (`D-137`) (`1` commit) | Cập nhật `docs/README.md`, `tech-stack.md`, `CLAUDE.md` khớp code đã giao. |
| 48 | 06/11 | **PR #41** (`78291a9`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Chuẩn bị Phase 16 (T202, T210, `cloud-runbook.md`) (`3` commit) | Tạo `vercel.json` (loại `/assets/` khỏi SPA rewrite `D-139`), `_shared/publishableKey.ts` (`D-138`) và runbook bàn giao cloud. |
| 49 | 06/11 | `422417f` | Claude Opus 5.5 (`MckhueVanPhuc`) | Phân công bước bàn giao Cloud Operator | Cập nhật phân tách trách nhiệm trong runbook & brief (`§26`). |
| 50 | 06/11 | `405abfc` | Claude Opus 5.5 (`MckhueVanPhuc`) | Vá lỗi env Production dính Tab/khoảng trắng (`D-141`, `D-142`) | Phát hiện biến `VITE_QR_PUBLIC_BASE_URL` dính ký tự Tab trên Production → thêm kiểm tra `parseEnv` + unit test; chốt phân quyền Vercel/Supabase (`D-141`). |
| 51 | 06/11 | `2e2bb47` | Claude Opus 5.5 (`MckhueVanPhuc`) | Ghi nhận re-check Production sau sửa cấu hình | Xác nhận lại Vercel/Supabase Auth (tắt public signup `D-145`) trên Production. |
| 52 | 07/11 | **PR #42** (`f94f260`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Vá lỗi link khôi phục mật khẩu Production (`D-149`) (`1` commit) | Sửa race `supabase-js` xóa `#access_token` trước khi `RecoveryPage` mount + unit test `session.test.ts`; re-check thành công trên Production. |
| 53 | 07/11 | **PR #43** (`2f5ef84`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Vá race quét lại E2E M02 V10 (`1` commit) | Chờ màn `/trip` ổn định trước lượt quét thứ hai trong V10. |
| 54 | 08/11 | **PR #44** (`f68ea80`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Làm lại màn Chọn ngôn ngữ (`SCR-M01-001`) (`3` commit) | Thiết kế nền rừng + logo sạch `logo-emblem.png` + tiêu đề song ngữ (`DV-60..DV-64`); chủ dự án cung cấp ảnh gốc và duyệt thiết kế. |
| 55 | 08/11 | `2343e6e` | Claude Opus 5.5 (`MckhueVanPhuc`) | Bổ sung bộ icon PWA từ logo sạch (`DV-65`) | Xuất `pwa-192`, `pwa-512`, `maskable`, `apple-touch-icon` + E2E `pwa-install.spec.ts`. |
| 56 | 10/11 | **PR #47** (`1cd1e09`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Redesign các màn du khách M01 & M02 (`5` commit) | Chủ dự án cho phép agent vẽ SVG icon mới trong `assets/icons/` (10/11); redesign Danh mục, Chi tiết tuyến, Chuyến đi nền giấy kem & rừng. |
| 57 | 10/11 | **PR #46** (`59acc58`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Giữ ngắt dòng đoạn giới thiệu điểm tham quan (`1` commit) | Sửa lỗi mất xuống dòng khi hiển thị nội dung điểm tham quan trên Production. |
| 58 | 10/11 | **PR #45** (`f4cf9a0`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Sửa vỡ cột Audit Log & lệch cột VI/EN (`D-150..D-152`) (`2` commit) | Cố định độ rộng bảng Audit, rút gọn 3 dòng + hộp thoại "Xem thêm", căn đều hai cột song ngữ editor M03. |
| 59 | 10/11 | **PR #49** (`1a5b945`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tem QR in tên tiếng Việt (`CHG-M03-2026-11-10-01`) (`2` commit) | In tên điểm tham quan trên tem QR, bỏ "In lại", ẩn mục thu hồi theo đề xuất người vận hành cloud. |
| 60 | 10/11 | **PR #48** (`d078c7b`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Sửa tràn hàng gói offline EN & thông số ở 375 px (`2` commit) | Giữ nút tải gói 1 hàng ở EN và căn thông số tuyến vừa màn hình 375 px. |
| 61 | 11/11 | **PR #50** (`b4dab60`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Redesign màn Nội dung QR (`SCR-M02-002`) (`2` commit) | Header rừng + thư viện ảnh điểm tham quan; cập nhật test route article. |
| 62 | 11/11 | `868a022` | Claude Opus 5.5 (`MckhueVanPhuc`) | Chuyển xác nhận lượt quét sang toast & gắn logo | Tinh chỉnh nhanh đầu trang nội dung QR sau khi xem bản build. |
| 63 | 11/11 | **PR #51** (`47301e8`) | Claude Opus 5.5 · Duyệt: `NTD138` | Redesign màn Kết thúc chuyến (`SCR-M02-003`) (`2` commit) | Trình bày màn kết quả trên ảnh rừng Cúc Phương + cố định heading E2E local-stack. |

### Chặng 6 — Mascot Mila (`005`) & Motion / Micro-interactions (`006`, 21/11 – 26/11/2026, Mốc #64–#79)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 64 | 21/11 | **PR #59** (`bc98995`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Tinh chỉnh khung điều hướng du khách & Shared Toast (gộp chuỗi `#57/#60`) (`4` commit) | Thu gọn thang chữ du khách, tách trang kết quả gợi ý riêng, thêm bottom tab bar + màn Quét QR `SCR-M02-005` + shared toast 6 s. |
| 65 | 23/11 | **PR #52** (`aa55027`) | Claude Opus 5.5 · Duyệt: `NTD138` | **Chuỗi tổng Mascot Mila v1.0 → v1.3** (`CHG-MASCOT-01..04`, `26` commit, gộp **17 stacked PR con**: `#55` foundation, `#56` US3, `#58` US1, `#61` US2, `#62` US4, `#63` assets đợt 1, `#64` docs v1.1, `#65` specs v1.1, `#66` bubble, `#67` motion, `#68` taps, `#69` docs v1.2, `#70` tiers, `#71` interacting, `#72` blink, `#73` docs v1.3, `#74` intro) | Toàn bộ engine/state machine/events/slots/catalog Mila, xuất 17 ảnh WebP từ PNG gốc của chủ dự án (chủ dự án quyết định thu ảnh mắt nhắm từ 2048→1254 px tiết kiệm 16 MB; ghép riêng vùng mắt 1,7–2,9%), kiểm thử thực tế trên Android Chrome LAN (22–23/11) và chỉnh qua 4 đợt Change Brief. |
| 66 | 23/11 | **PR #75** (`6ea1fa1`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Mascot US7 Chuẩn bị cùng Mila (`1` commit) | Thêm slot trên Chi tiết tuyến, Gợi ý tuyến & Gói offline (`DV-67..DV-75`). |
| 67 | 23/11 | **PR #76** (`01ca7b0`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Mascot US5 Giúp khi quét khó (`1` commit) | Mila đồng hành khi lỗi camera/đang tra mã (`DV-76..DV-82`). |
| 68 | 23/11 | **PR #77** (`760d0a1`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Mascot US6 Bình tĩnh về mạng (`1` commit) | Giữ `BR-MAS-20` thắng Behavior Matrix khi đang đọc (`DV-83..DV-86`). |
| 69 | 23/11 | **PR #78** (`7c29104`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Mascot Phase 11 Polish (`1` commit) | Kiểm tra tắt feature flag, rà UI và đồng bộ bộ thiết kế `docs/mascot/`. |
| 70 | 24/11 | **PR #79** (`3468ab1`) | Claude Opus 5.5 · Duyệt: `NTD138` | Mila v1.4/v1.5 + hồ sơ gói `006` (`CHG-MOTION-01`, `CHG-MASCOT-05`) (`3` commit) | Cập nhật Mila năng động hơn, bong bóng 15 s, chủ dự án xem 5 phương án mockup màn kết quả chọn **E** và chốt sửa `DV-92`. |
| 71 | 25/11 | **PR #80** (`698cf83`) | Claude Opus 5.5 · Duyệt: `NTD138` | Motion Wave 1 (`006` T001–T032) (`2` commit) | Hoàn tất plan/tasks gói `006`, công tắc chuyển động chung, phản hồi nhấn T1, thanh tiến trình mở khóa, chốt `DV-01` về CLS nền. |
| 72 | 25/11 | **PR #81** (`fd7a94e`) | Claude Opus 5.5 · Duyệt: `NTD138` | Motion Wave 2 (`006` T033–T045) (`1` commit) | Chuyển cảnh crossfade, reveal on scroll, skeleton shimmer, xuất ảnh Mila đợt 4 (`70,1 KB`). Ghi nhận `DV-04`/`DV-05` chờ chủ dự án chốt. |
| 73 | 25/11 | **PR #82** (`209c8ea`) | Claude Opus 5.5 · Duyệt: `NTD138` | Motion Wave 3 (`006` T046–T059) (`1` commit) | Chủ dự án chốt `DV-04(a)` & `DV-05(b)` (`amazed` khi mở khóa điểm); **từ chối 3/4 ảnh khung phụ đợt 4B** (`wave-f2`, `cheer-f2`, `proud-blink`) qua kiểm bằng mắt (`DV-06`), chỉ nhận `walk-f2`. |
| 74 | 25/11 | **PR #83** (`0ea7dea`) | Claude Opus 5.5 · Duyệt: `NTD138` | Sửa lỗi sau test Production (`CHG-MASCOT-06`) (`1` commit) | Câu chạm riêng từng màn, Mila chào mỗi lần vào màn, hero danh mục phương án C, cho kết thúc chuyến bất kỳ lúc nào (`spec-M02` v3.4). |
| 75 | 25/11 | `d7d572e` | Claude Opus 5.5 (`Nguyen Tuan Dat`) | Thêm PDF Hướng dẫn sử dụng | Bổ sung tài liệu hướng dẫn người dùng đầu tiên. |
| 76 | 25/11 | **PR #84** (`d153e43`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Nâng cấp giao diện Danh mục tuyến (`1` commit) | Thanh tab nổi, brand wordmark, thẻ tuyến phủ chữ & dải rừng. |
| 77 | 25/11 | `1cb3029` | Claude Opus 5.5 (`MckhueVanPhuc`) | Thử wordmark 2 dòng cạnh logo | Điều chỉnh bố cục tiêu đề thương hiệu trên thanh app. |
| 78 | 25/11 | `352a680` | Claude Opus 5.5 (`MckhueVanPhuc`) | Đổi lại wordmark 1 dòng, nền giấy đồng nhất | Chủ dự án xem thực tế và chốt đưa tên thương hiệu về 1 dòng. |
| 79 | 26/11 | **PR #85** (`75e10a0`) | Claude Opus 5.5 · Duyệt: `NTD138` | Chặn cuộn ngang trên mọi màn mobile (`1` commit) | Sửa lỗi tràn ngang trên màn điện thoại hẹp. |

### Chặng 7 — Kiểm thử thực địa M02, Thiết kế lại Du khách & Nhãn Hướng dẫn viên (28/11 – 02/12/2026, Mốc #80–#99)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 80 | 28/11 | **PR #86** (`d7a857d`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Sửa màn Chuyến đi (`CHG-MASCOT-07`, M02-04/13/14) (`1` commit) | Thêm thẻ tuyến đang đi, điểm tiếp theo, hàng đã quét bấm được; loại từ cấm *"đến nơi"* khỏi câu Mila (`DV-98`). |
| 81 | 28/11 | **PR #87** (`25cc314`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Sửa Scanner & Khách tự do (`CHG-MASCOT-08`, `BUG-020`) (`2` commit) | Thêm chuyển VI/EN trong scanner, khung quét, hướng dẫn bật camera, ưu tiên nút Kết thúc khi đủ điểm, chuyển gợi ý khách tự do thành toast 4 s. |
| 82 | 28/11 | **PR #88** (`0819866`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Gộp thẻ lỗi nội dung (`CHG-MASCOT-09`, `BUG-028`) (`3` commit) | Gộp thông báo mâu thuẫn thành 1 thẻ rõ ràng kèm nút hành động; ghi nhận chủ dự án bác bỏ `BUG-031` và xác nhận `M02-31` không phải lỗi chức năng (`DV-105`, `DV-107`). |
| 83 | 28/11 | `8258bc0` | Claude Opus 5.5 (`MckhueVanPhuc`) | Chung hóa bước bật camera & "Thử lại" gọi lại quyền | Cải thiện luồng xin lại quyền camera khi người dùng bấm Thử lại. |
| 84 | 28/11 | **PR #89** (`21e10af`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Redesign màn Kết thúc chuyến (`CHG-MASCOT-10`, M02-43/44/48) (`1` commit) | Xây dựng lại màn kết quả theo bản mô phỏng HTML 3 trạng thái đã duyệt; chủ dự án chốt copy trong `SC-M02-013` v3.6 (`DV-108`). |
| 85 | 28/11 | `8342f2c` | Thủ công (`MckhueVanPhuc`) | Cập nhật `README.md` | Chỉnh sửa trực tiếp README. |
| 86 | 28/11 | **PR #90** (`8528e61`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Ẩn nút Quay lại cho khách tự do & tải ảnh QR màn kết thúc (`2` commit) | Tối ưu hiển thị ảnh thumbnail điểm dừng ở màn kết thúc và tránh gọi thừa effect. |
| 87 | 28/11 | **PR #92** (`d68e063`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tinh chỉnh trang kết quả gợi ý & chuyển màn (`1` commit) | Bỏ chip tiêu chí dư ở trang kết quả, sửa chuyển màn không đè thanh tab. |
| 88 | 28/11 | **PR #93** (`0fc2c83`) | Claude Opus 5.5 · Duyệt: `NTD138` | Ảnh Mila Đợt 5 `ma-18-point-left` (`1` commit) | Xuất WebP (`13,3 KB` vào precache) từ ảnh gốc chủ dự án thiết kế; Mila chỉ tay vào nút Gợi ý tuyến. |
| 89 | 29/11 | **PR #94** (`7515e5e`) | Claude Opus 5.5 · Duyệt: `NTD138` | Sắp xếp lại Chi tiết tuyến (`1` commit) | Đưa Cảnh báo an toàn lên sát nút Bắt đầu; thêm giải thích vùng mất sóng ở ô tải gói. |
| 90 | 29/11 | **PR #95** (`c9022f2`) | Claude Opus 5.5 · Duyệt: `NTD138` | Đổi tên màn Tài nguyên → Cài đặt (`1` commit) | Đổi tên và nhóm mục Tuyến đã tải về trong màn `SCR-M01-004`. |
| 91 | 29/11 | **PR #96** (`58ac0c3`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hero Danh mục theo thiết kế chủ dự án (`1` commit) | Cài đặt bố cục hero mới theo mockup duyệt. |
| 92 | 29/11 | **PR #97** (`9b7ca84`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hiệu ứng thiên nhiên (bướm, chim, đom đóm) ở Danh mục (`1` commit) | Thêm lớp trang trí T3 (tự tắt khi tắt hiệu ứng chuyển động). |
| 93 | 29/11 | **PR #98** (`d227d1d`) | Claude Opus 5.5 · Duyệt: `NTD138` | Đồng bộ cảnh rừng & sinh vật bay cho màn Cài đặt (`1` commit) | Đồng nhất ngôn ngữ hình ảnh giữa Danh mục và Cài đặt. |
| 94 | 29/11 | **PR #99** (`632d873`) | Claude Opus 5.5 · Duyệt: `NTD138` | Sửa tầng hiển thị sinh vật bay sau thẻ (`1` commit) | Chỉnh z-index không che chữ thẻ và lược 2 câu thừa trên Cài đặt sau khi xem thực tế. |
| 95 | 29/11 | **PR #100** (`4f0d7c1`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tìm kiếm tuyến theo tên tuyến/điểm dừng (`CHG-SEARCH-01`) (`1` commit) | Cài đặt ô tìm kiếm tức thời không đổi DB (`spec-M01` v3.4). |
| 96 | 30/11 | **PR #91** (`5a1a142`) | Claude Opus 5.5 · Duyệt: `NTD138` | Lô DB #1: Gợi ý chọn nhiều & Thẻ tuyến (`CHG-REC-01`, `CHG-CARD-01`) (`4` commit) | Cài chọn nhiều tiêu chí, `guideTags`, `Đi theo đoàn`, thẻ tuyến mới, migration #15 & audit an toàn trước migration. |
| 97 | 30/11 | **PR #101** (`cb3640f`) | Claude Opus 5.5 · Duyệt: `NTD138` | Sửa lỗi nghiệp vụ nhãn Hướng dẫn viên — Frontend (`CHG-GUIDE-02`) (`1` commit) | Chủ dự án phát hiện chọn "Cần hướng dẫn viên" ra mọi tuyến → đổi nghĩa sang **loại trừ bắt buộc** vì an toàn rừng. |
| 98 | 30/11 | **PR #102** (`152274c`) | Claude Opus 5.5 · Duyệt: `NTD138` | Lô DB #2: Chặn xuất bản trùng 2 nhãn hướng dẫn viên (`CHG-GUIDE-02`) (`1` commit) | Thêm migration #16 + pgTAP `guide_01_exclusive.test.sql` khóa logic phía Postgres. |
| 99 | 02/12 | **PR #103** (`8ac9fad`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Sửa Mila đè tiêu đề Gợi ý & toast offline (`1` commit) | Chỉnh bố cục chống đè chữ ở Gợi ý tuyến và giữ rõ thẻ chỉ dùng online. |

### Chặng 8 — Âm thanh, Hiệu ứng nút & Tinh chỉnh UI Mobile (07/12 – 08/12/2026, Mốc #100–#103)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 100 | 07/12 | **PR #104** (`bd9f63f`) | Claude Opus 5.5 · Duyệt: `NTD138` | Nhạc nền trên M01/M02 (`CHG-MUSIC-01`) (`1` commit) | Tạo `src/shared/music/` (Web Audio), công tắc ở Cài đặt, tự dừng khi phát media điểm dừng/mở camera. |
| 101 | 07/12 | **PR #105** (`c7a8bf5`) | Claude Opus 5.5 · Duyệt: `NTD138` | Âm lượng, SFX & hiệu ứng nút (`CHG-AUDIO-02`) (`3` commit) | Cài SFX & hiệu ứng lơ lửng/vệt sáng. **Sau khi thử trên loa điện thoại thật**, chủ dự án chốt **D11**: hạ nhạc `0.85 → 0.67`, vệt sáng `5,2 s → 4 s`, thêm tiếng "tách" 3 nút chính (`814b011`); tắt lơ lửng khi chạy Playwright (`5803653`). |
| 102 | 08/12 | **PR #106** (`51c86f2`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Làm lại thẻ Cảnh báo an toàn & tiêu đề tuyến 1 dòng (`1` commit) | Tối ưu khả năng đọc thẻ cảnh báo và tên tuyến trên mobile. |
| 103 | 08/12 | **PR #107** (`95a89b7`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tinh chỉnh 5 chi tiết UI du khách (`CHG-UI-01`) (`1` commit) | Thực thi trọn vẹn D1–D5 từ ảnh chụp màn hình điện thoại của chủ dự án. |

### Chặng 9 — Observability 10/10, Hiệu năng, Tối ưu ảnh & SEO/PSI (08/12 – 12/12/2026, Mốc #104–#115)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 104 | 08/12 | **PR #108** (`0d36e8a`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Chuẩn hóa Observability 10/10 (`CHG-OBS-01`) (`1` commit) | Dựng Edge Function `health` (`/livez`, `/readyz`), `_shared/logger.ts`, `_shared/telemetry.ts`, Sentry, Grafana dashboard, alert rules, `observability-slo.md` & `runbooks.md`. |
| 105 | 08/12 | **PR #109** (`46545bb`) | Claude Opus 5.5 · Duyệt: `NTD138` | Vá `local-stack` E2E & lập báo cáo kiểm định local (`2` commit) | Sửa 2 ca E2E fail do nút lơ lửng (`2d06672`) và lập [performance-report-2026-12-08.md](operations/performance-report-2026-12-08.md) (80.000 req load test 0% lỗi, phát hiện LCP/ảnh nặng). |
| 106 | 08/12 | **PR #110** (`1848fc1`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tối ưu ảnh WebP & precache (`CHG-PERF-01`) (`1` commit) | Nén logo/favicon/ảnh nền WebP, loại ảnh 568 KB khỏi precache; tôn trọng quyết định chủ dự án giữ nguyên bong bóng Mila. |
| 107 | 10/12 | **PR #112** (`441087f`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Vá phát hiện cloud `P3`–`P7` (`2` commit) | Khóa đọc 6 biến trong `env.ts` chặn lộ 19 biến `VITE_VERCEL_*` (`eeaf8ad`), gửi OTLP bằng `waitUntil`, tải source map lên Sentry không công khai `.map` (`8a853a1`). |
| 108 | 10/12 | **PR #111** (`ed8ffcf`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Ghi nhận kiểm định Cloud & Sentry Production (`2` commit) | Cập nhật §8 báo cáo hiệu năng sau khi chủ dự án sửa DSN Sentry và kiểm thử lỗi thật trên Production. |
| 109 | 10/12 | **PR #113** (`4c0bca5`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tắt tạo Sentry deploy trong build Vercel (`1` commit) | Loại lỗi 404 trong log build Vercel khi tải source map. |
| 110 | 11/12 | **PR #114** (`3f493dc`) | Claude Opus 5.5 · Duyệt: `NTD138` | Xác nhận `P3–P7` Production & bảng chấm 7/10 (`1` commit) | Ghi nhận tiến độ triển khai Edge và 3 hạng mục còn lại để lên 10/10. |
| 111 | 11/12 | **PR #115** (`05cb62d`) | Claude Opus 5.5 · Duyệt: `NTD138` | Sửa span gốc OTLP trên Tempo (`1` commit) | Khắc phục cảnh báo `<root span not yet received>` trên Grafana Tempo (`b8137e9`). |
| 112 | 11/12 | **PR #116** (`f010092`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hoàn thiện Grafana USE metrics & đạt 10/10 (`1` commit) | Nối Supabase Metrics API cho nhóm USE và chốt bảng chấm **10/10 tiêu chí Observability**. |
| 113 | 11/12 | **PR #117** (`ebafdbb`) | Claude Opus 5.5 · Duyệt: `NTD138` | Tối ưu SEO (meta description + `robots.txt`) (`1` commit) | Nâng điểm SEO PageSpeed Insights từ 83 lên 100. |
| 114 | 11/12 | **PR #118** (`e5c0431`) | Claude Opus 5.5 · Duyệt: `NTD138` | Chặn Service Worker nuốt `/robots.txt` (`1` commit) | Thêm `navigateFallbackDenylist` cho `/robots.txt` (`7757207`), xác nhận lại PSI Mobile 98, SEO 100. |
| 115 | 12/12 | **PR #119** (`dd74f29`) | Claude Opus 5.5 · Duyệt: `MckhueVanPhuc` | Đo PSI cả 3 trang chính Production (`2` commit) | Lưu link kiểm chứng PSI công khai (Mobile 94–98, Desktop/A11y/Best Practices/SEO = 100). |

### Chặng 10 — Bản đồ VQG Cúc Phương Offline — Park Map (`015`, v1.0 → v1.6, 12/12 – 19/12/2026, Mốc #116–#126)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 116 | 12/12 | **PR #120** (`9e07a49`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Baseline Park Map (`CHG-MAP-2026-12-11-01`) (`1` commit) | Tạo `spec-Map.md` v1.0, `function-list-Map.md`, Constitution v2.3.0, gói Spec-Kit `015` và icon SVG bản đồ. |
| 117 | 14/12 | **PR #121** (`fb98444`) | Claude Opus 5.5 · Duyệt: `NTD138` | Cài đặt trọn gói `015` Park Map v1.1 (`11` commit) | Pin `maplibre-gl`/`pmtiles` (duyệt T002), điền **15 tọa độ thật do chủ dự án cung cấp** (2 điểm còn lại giữ `[NEEDS CLARIFICATION]`), cắt `cuc-phuong.pmtiles` + glyphs tiếng Việt, cài bong bóng bản đồ, `noDataEffect.test.ts`, 12 ca E2E. Chủ dự án duyệt `DV-MAP-08`. |
| 118 | 15/12 | **PR #122** (`5b2a098`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Refactor Park Map v1.2 (`OD-MAP-12..15`) (`1` commit) | Bong bóng ẩn mờ khi rỗi, dọn bounds, style sắc nét hơn, thanh điểm dừng sau vòng thử đầu. |
| 119 | 15/12 | **PR #123** (`914d21d`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Park Map: ảnh QR, bottom sheet vuốt & sửa viền trắng (`2` commit) | Sửa viền trắng khung bản đồ (`eb0f78e`), nạp ảnh điểm dừng từ QR và bottom sheet vuốt đóng cho đủ 15 điểm song ngữ. |
| 120 | 16/12 | **PR #124** (`bd65899`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Park Map v1.3 UX & hiệu ứng điểm đã quét (`OD-MAP-16..19`) (`2` commit) | Khóa xoay nhẹ, hiệu ứng mở khóa điểm khi quét QR, highlight quét tự do, vá E2E overlap với Mila (`dc7642d`). |
| 121 | 16/12 | `e8aa3e0` | Không gắn trailer (`MckhueVanPhuc`) | Gộp `style.json` 1 nguồn nhãn & header 1 dòng | Gọn hóa thanh GPS pill và tiêu đề bản đồ trên mobile. |
| 122 | 16/12 | `428ca59` | Không gắn trailer (`MckhueVanPhuc`) | Vá lỗi mất chữ tiếng Việt bản đồ offline | Giữ nguyên placeholder `{fontstack}/{range}` trong URL glyphs khi bundle Vite. |
| 123 | 16/12 | `e8f2e01` | Không gắn trailer (`MckhueVanPhuc`) | Vá lỗi TypeScript `exactOptionalPropertyTypes` | Đảm bảo `npm run typecheck` xanh sạch sau refactor `buildMapStyle`. |
| 124 | 17/12 | **PR #125** (`86e705d`) | Claude Opus 5.5 · Duyệt: `NTD138` | Park Map v1.4 & sửa pin bị bottom sheet che (`OD-MAP-20..23`) (`2` commit) | Ảnh pin offline, sóng khi quét lại, điểm ngoài tuyến, sửa tính chiều cao bằng `getContainer()` (`c2f59dd`) để pin luôn nằm trên bottom sheet. |
| 125 | 19/12 | **PR #126** (`33e2def`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Park Map v1.6 Hybrid Việt Nam & Mila hỏi GPS (`OD-MAP-24..27`) (`1` commit) | Nâng cấp bản đồ **Hybrid OpenFreeMap toàn Việt Nam khi online + PMTiles offline**, popup Mila hỏi GPS lần đầu và hướng dẫn bật quyền iOS/Android (`2f8a8e8`). |
| 126 | 19/12 | `2c64a94` | Claude Opus 5.5 (`Nguyen Tuan Dat`) | Cập nhật PDF Hướng dẫn sử dụng (19/12) | Đồng bộ tài liệu hướng dẫn người dùng bản mới nhất (nén từ 6,7 MB → 4,0 MB). |

### Chặng 11 — Kiểm định Tổng thể, Vá `BUG-028` & Đóng gói Stage 1 (20/12/2026, Mốc #127–#129)

| # | Ngày | PR / SHA | Công cụ AI / Tác giả | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 127 | 20/12 | `6fb0c09` | Antigravity (`MckhueVanPhuc`) | Audit toàn repo theo rubric Stage 1 & đồng bộ tài liệu | Đồng bộ 5/7 `README.md`, `MVP-Scope.md`, `data/`, `specs/015`, tạo [traceability-matrix.md](traceability-matrix.md), [test-report.md](test-report.md), [test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx) (60 AC + 27 bug) & `ai-usage-log.md`. Chủ dự án khóa giữ 7 file nháp untracked và không tự bịa feedback người dùng thật. |
| 128 | 20/12 | `e239484` | Antigravity (`MckhueVanPhuc`) | Vá dứt điểm `BUG-028` trên màn Cài đặt | Sửa CSS hộp thoại xác nhận xóa gói offline luôn nổi cố định (`OfflinePage.module.css`) + thêm E2E hồi quy (`offline-package.spec.ts`). |
| 129 | 20/12 | `22cc8ba` | Antigravity (`MckhueVanPhuc`) | Đồng bộ Test Report & Excel sau khi đóng `BUG-028` | Cập nhật trạng thái đóng `BUG-028` trên cả [test-report.md](test-report.md) và [test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx). |

### Chặng 12 — Vá lỗi sau test Production, Phản hồi người dùng & Hoàn thiện gói nộp (21/12 – 22/12/2026, Mốc #130–#140)

| # | Ngày | PR / SHA | Công cụ AI / Người duyệt | Yêu cầu / Change Brief | Đầu ra chính & Review của Con người |
|---|---|---|---|---|---|
| 130 | 21/12 | **PR #127** (`88b8b40`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hộp thoại xác nhận luôn nổi giữa màn (`1` commit, `fb3a293`) | `Dialog` dùng chung render qua `createPortal` vào `document.body` để `.page > *` không ghi đè `position: fixed` (gốc của `BUG-028`), thu cỡ chữ câu hỏi và căn đều hai bên. |
| 131 | 21/12 | **PR #128** (`e4e32f1`) | Không gắn trailer · Duyệt: `MckhueVanPhuc` | Sửa tràn ngang màn Kết thúc chuyến & header tự ẩn (`1` commit, `7a7bcc4`) | Đóng `BUG-029` (tên tuyến dài làm vỡ khung 360 px) bằng `grid-template-columns: minmax(0, 1fr)`, thêm `useAutoHideHeader` cho header M01/M02 kèm unit test và E2E hồi quy (`end.spec.ts`, `no-horizontal-scroll.spec.ts`). |
| 132 | 21/12 | **PR #129** (`23d0f89`) | Antigravity · Duyệt: `MckhueVanPhuc` | Bổ sung đầy đủ AI Usage Log (`1` commit, `7a7d213`) | Viết lại tài liệu này: luồng Spec-Kit, quy trình Change Brief/PR, Key Prompts và nhật ký toàn bộ mốc Git. |
| 133 | 21/12 | `801a3b8` | Không gắn trailer (`MckhueVanPhuc`) | Ghi rõ mốc commit kiểm chứng trong Test Report | Thay cụm "commit mới nhất" bằng SHA cụ thể để số liệu kiểm thử truy vết được. |
| 134 | 21/12 | `f2261f1` | Không gắn trailer (`MckhueVanPhuc`) | Thêm Requirement Elicitation | Đưa [Requirement Elicitation.pdf](../Requirement%20Elicitation.pdf) (phỏng vấn cán bộ Vườn, problem statement) vào repo và README. |
| 135 | 21/12 | `ed4b4e3` | Không gắn trailer (`MckhueVanPhuc`) | Cập nhật phản hồi người dùng thật & Excel | Bổ sung Phần 5 [test-report.md](test-report.md) (`FB-01`–`FB-07`), thay file Excel mới, thêm `BUG-029`. |
| 136 | 21/12 | `c8f93e6` | Không gắn trailer (`MckhueVanPhuc`) | Chốt mốc kiểm chứng `7a7bcc4` | Gom gọn mục 2.1 Test Report về đúng commit đóng `BUG-029`. |
| 137 | 22/12 | `0d9f729` | Không gắn trailer (`MckhueVanPhuc`) | Gộp kết quả E2E toàn trình | Ghi tổng `212/212` E2E active PASS (gồm lần chạy riêng project `park-map`) vào bảng 2.1 Test Report. |
| 138 | 22/12 | **PR #130** (`54783d1`) | Claude Opus 5.5 · Duyệt: `NTD138` | Hoàn thiện gói nộp Stage 1 theo rà soát rubric (`3` commit) | Đồng bộ số liệu tài liệu này, sửa trạng thái T049, ghi chú hai hệ mã bug, làm rõ ranh giới Won't của Park Map, ghi chú đối chiếu ERD với 16 migration và thêm ma trận phủ **100/100** tiêu chí chấp nhận `SC-*` ([traceability-matrix.md](traceability-matrix.md) §4). Nhóm chọn các hạng mục cần sửa từ báo cáo rà soát và duyệt PR trước khi merge. |
| 139 | 22/12 | **PR #131** (`844d397`) | Không gắn trailer · Merge: `MckhueVanPhuc` (Đạt duyệt) | Bong bóng Mila dạng popover, bottom sheet bản đồ đóng mượt & header "Lối mòn rêu" (`1` commit, `1d75b9a`) | Bong bóng Mila trên `SCR-M01-001..003` nổi `position: absolute`, nội dung bên dưới đứng yên (`0 px`) và tự đóng khi chạm ra ngoài hoặc cuộn; Mila ở Chi tiết tuyến dời lên cạnh tiêu đề để Cảnh báo an toàn và nút Bắt đầu đứng yên; bottom sheet Park Map ẩn thanh cuộn và trượt đóng mượt; header mới với nhóm token `--header-*`, `--lang-pill-*` và 2 SVG trang trí. Người dùng duyệt phương án (Option 1, 22/12) và cập nhật §5.1 [spec-Mascot.md](spec/spec-Mascot.md); kèm unit test `MascotHost.test.tsx`, `MapOverlay.test.tsx` và E2E hồi quy (`mascot-layout.spec.ts` kiểm tra `0 px` dịch chuyển ở 320/360/390/430 px, `park-map.spec.ts`). |
| 140 | 22/12 | **PR #132** (merge commit) | Claude Opus 5.5 · Duyệt: `NTD138` | Đồng bộ gói nộp theo PR `#131` (`1` commit) | Ghi bản sửa bố cục 22/12 vào change notes của spec-Mascot v1.11 và đồng bộ slot Chi tiết tuyến (§5.1, US-MAS-07, BR-MAS-12), design-system §4.3.2/§7/§9.3a và screen spec `SCR-M01-001`/`003`; chạy lại toàn bộ cổng kiểm thử trên `844d397` và cập nhật [test-report.md](test-report.md) §2.1, [traceability-matrix.md](traceability-matrix.md) và số liệu tài liệu này. |

---

## 6. Tổng hợp Toàn bộ Can thiệp Human-in-the-Loop & Quyết định Sửa đổi AI

Bảng dưới đây tổng hợp đầy đủ **14 nhóm quyết định phản biện, từ chối và điều chỉnh trực tiếp của con người** xuyên suốt toàn bộ 7 gói Spec-Kit, giai đoạn cloud và kiểm thử thực địa (truy vết chính xác đến từng mã quyết định trong repo):

| # | Giai đoạn / Gói | Đề xuất / Đầu ra ban đầu của AI | Phát hiện khi Con người Review | Quyết định & Hành động điều chỉnh | Bằng chứng truy vết |
|---|---|---|---|---|---|
| 1 | Rebaseline Data (`S1–S4`) | Mô hình cũ giữ `ENT-DATA-004 CheckpointContent` và có xu hướng gộp shape transport với entity lưu trữ. | Đối chiếu `spec-M03` v3.7: cần mô hình bất biến theo revision và tách bạch transport vs canonical. | Chốt **Human Gate 1**: retire `CheckpointContent`, dùng `ENT-DATA-017 Revision` (16 entity chuẩn), giữ tách `SessionSyncRecord` và `SessionRecord`. | [data/05-review.md](../data/05-review.md) (PASS 28/10) |
| 2 | `003` M03 Foundation & US1 | `tech-stack.md` chọn declarative router nhưng `useBlocker`/`errorElement` không chạy; `tasks.md` T071 tự thêm hộp xác nhận khóa tài khoản. | Xác minh `react-router` 8.5.1 và đối chiếu `spec-M03 BR-M03-L12` (không cho phép hộp xác nhận khóa tài khoản). | Chốt **D-1** chuyển React Router data mode + đồng bộ ngược 3 `plan.md`; **D-9** từ chối thêm UI ngoài spec, ép sửa `tasks.md` T071; chốt **D-3** kiểm tên file thật ở client. | [003/validation-report.md](../specs/003-m03-operations-content-administration/validation-report.md) (`D-1`, `D-3`, `D-9`) |
| 3 | `003` M03 US3, US6 & Backend B | Đề xuất 1 tick quyền ảnh chung (D-24), đóng điểm dừng không tuyến thiếu câu thông báo (D-55), `provision_initial_reviewer` bị chặn qua REST (D-88), CHECK ngôn ngữ nói chặn lưu nháp AV (D-95). | Đối chiếu `spec-M03 §6.3` ("confirmed file by file"), `DAC-M03-059`, và kiểm thử trực tiếp trên Supabase local. | Bắt giữ tick từng ảnh (**D-24**), mở `spec-M03` thêm `MSG-CLOSE-NO-ROUTES` trước khi code (**D-55**), tách 2 bước cấp Reviewer (**D-88**), nới CHECK AV và cập nhật Physical Schema (**D-95**), sửa tối ưu `build_journey` (**D-127**) & che secret log CI (**D-134**). | [003/validation-report.md](../specs/003-m03-operations-content-administration/validation-report.md) (`D-24`, `D-55`, `D-88`, `D-95`, `D-127`, `D-134`) |
| 4 | `001` & `002` PWA Offline & QR | Cần quyết định cách tách test hook khỏi production bundle, dịch nhãn ngoài bảng copy, và xử lý lỗi StrictMode/giờ thực. | Kiểm tra bundle production, chạy CI PR `#13–#22`, `#32`, `#38` và đối chiếu `spec-M01 §9.2`. | Chốt `dist-e2e/` (`DV-01`), duyệt bản dịch EN (`DV-13`, `DV-30`, `DV-40`, `M02 D-1`), áp quy tắc không tự merge (`DV-20`), yêu cầu sửa 4 điểm sau review PR (`DV-57`), lỗi StrictMode (`bcdf3e0`) và đồng hồ 24h (`D-135`). | [001/validation-report.md](../specs/001-m01-route-planning-preparation/validation-report.md), [002/validation-report.md](../specs/002-m02-field-quest-experience/validation-report.md) |
| 5 | `004` AI Translation | Plan chọn `gemini-2.5-flash` và dự kiến đưa `MSG-AI-*` vào bảng tin nhắn M03. | Kiểm chứng tài liệu Gemini API thấy `2.5-flash` sắp deprecated; gộp vào M03 phá `sqlCatalog.test.ts` và phát sinh migration thừa. | Đổi sang **`gemini-3.5-flash-lite`** (**D-2**), tách riêng `translationMessages.ts` (**D-1**), tự test khóa thật (T033) và kiểm bundle 0 rò rỉ key. | [004/validation-report.md](../specs/004-ai-translation/validation-report.md) (`D-1`, `D-2`) |
| 6 | Phase 16 Cloud Production | Triển khai thực tế lên Vercel + Supabase Cloud. | Phát hiện giới hạn quyền GitHub-Vercel (`D-141`), biến env dính ký tự Tab (`D-142`), SMTP chưa dùng App Password (`D-147`), race xóa `#access_token` khôi phục mật khẩu (`D-149`), vỡ cột Audit Log & lệch cột VI/EN (`D-150..152`). | Phân tách Chủ dự án giữ Vercel / Operator giữ Supabase (`D-141`), chặn khoảng trắng trong `parseEnv` (`405abfc`), chụp URL trước khi init `supabase-js` (`159d465`), cố định bảng Audit & căn đều VI/EN (`7518e17`, `eb34292`). | [003/validation-report.md](../specs/003-m03-operations-content-administration/validation-report.md) (§26–§29) |
| 7 | `005` & `006` Ảnh Mascot Mila | Ảnh mắt nhắm gốc 2048 px làm nặng repo (~22 MB); đợt 4B script xuất 4 khung phụ animation. | Phóng to soi trực quan bằng mắt: 3 khung `wave-f2`, `cheer-f2`, `proud-blink` lệch cỡ đầu, mờ thân, đổi màu mõm. | Thu bản mắt nhắm về 1254 px (tiết kiệm 16 MB) và ghép riêng vùng mắt 1,7–2,9%; **từ chối xuất 3 ảnh đợt 4B**, chỉ nhận `ma-15-walk-f2` (`DV-06`). | [assets/mascot/README.md](../assets/mascot/README.md), [006/validation-report.md](../specs/006-visitor-motion/validation-report.md) (`DV-06`) |
| 8 | `005` & `006` Hành vi Mila & Motion | Đề xuất giữ nguyên 5 phương án bố cục màn kết quả, hiệu ứng ảnh chung chuyển trang (`DV-04`), tư thế `amazed` ở AVATAR không hiện (`DV-05`), câu Mila có chữ *"đến nơi"* (`DV-98`), báo lỗi `BUG-031`. | Đối chiếu trực quan trên máy thật & `BR-MAS-04`/`SC-M02-013`. | Chọn phương án **E** + sửa `DV-92`; chốt `DV-04(a)` giữ crossfade & `DV-05(b)` dùng `amazed` khi mở khóa điểm; đổi *"đến nơi"* → *"Tìm tem QR ở đó..."*; **bác bỏ `BUG-031`** & xác nhận `M02-31` không phải lỗi chức năng (`DV-105`, `DV-107`). | [005/validation-report.md](../specs/005-visitor-mascot/validation-report.md), [006/validation-report.md](../specs/006-visitor-motion/validation-report.md) |
| 9 | `007`–`010` Gợi ý & Nhãn Hướng dẫn viên | `CHG-REC-01` (D4/D5) hiểu "Cần hướng dẫn viên" là tùy chọn và gán cả hai nhãn cho mọi tuyến. | Thử thực tế sau migration #15: lọc "Cần hướng dẫn viên" trả về tất cả tuyến, gây rủi ro an toàn cho cung đường rừng nguy hiểm. | Ra ngay `CHG-GUIDE-2026-11-30-02` đổi sang **loại trừ bắt buộc** cả frontend (`a34bb53`) và DB constraint migration #16 (`f25af12`). | [010/guide-02](../specs/010-guide-exclusive/change-brief-CHG-GUIDE-2026-11-30-02.md), `PR #101–#102` |
| 10 | `011`–`013` Âm thanh & UI Mobile | Nhạc nền 0.85, vệt sáng 5,2 s và bố cục nút/hộp thoại theo thiết kế lý thuyết. | Thử trực tiếp qua loa và màn hình điện thoại thật: nhạc gắt, thiếu phản hồi nút chính, 5 chi tiết UI cần tinh chỉnh. | Chốt **D11** (`0.85 → 0.67`, vệt sáng `4 s`, thêm tiếng "tách" 3 nút chính, `814b011`) và **D1–D5** (`e764402`). | `CHG-AUDIO-2026-12-07-02`, `CHG-UI-2026-12-08-01` |
| 11 | `014` & Observability / SEO | Báo cáo hiệu năng đề xuất sửa cả ảnh lẫn bong bóng Mila; trên cloud lộ 19 biến `VITE_VERCEL_*` (`P3`), thiếu source map (`P7`), span Tempo thiếu root, SW nuốt `/robots.txt`. | Chủ dự án ưu tiên giữ trải nghiệm Mila; kiểm định cloud/PSI phát hiện từng lỗi cấu hình Production. | Duyệt nén ảnh WebP nhưng **chọn giữ nguyên bong bóng Mila** (`CHG-PERF-01`); khóa `env.ts` (`eeaf8ad`), upload source map Sentry (`8a853a1`), vá OTLP root span (`b8137e9`), tách `/robots.txt` khỏi SW (`7757207`) → đạt **10/10 Observability & PSI SEO 100**. | [performance-report-2026-12-08.md](operations/performance-report-2026-12-08.md), `PR #110–#119` |
| 12 | `015` Park Map — Tọa độ thực địa | Cần tọa độ 17 điểm dừng trong rừng Cúc Phương. | LLM không được phép đoán tọa độ địa lý trong rừng sâu. | Khóa cứng trong `CHG-MAP-01`: chủ dự án tự đối chiếu `checkpointId` và cung cấp **15 tọa độ thật**; 2 điểm chưa khảo sát giữ `[NEEDS CLARIFICATION]` (`OD-MAP-11`, `DV-MAP-02`). | [spec-Map.md](spec/spec-Map.md) §5.3, `PR #121` |
| 13 | `015` Park Map — 5 vòng test điện thoại | Bản v1.1 kẹp chặt khung Cúc Phương, dùng `getCanvasContainer()` làm pin bị bottom sheet che, bị mất chữ tiếng Việt khi bundle glyphs, không thấy vị trí khi thử ở Hà Nội. | Kiểm thử trực tiếp 5 vòng trên điện thoại thật (`PR #122–#126`). | Sửa giữ literal `{fontstack}/{range}` (`428ca59`), đổi sang `getContainer()` (`c2f59dd`), xóa viền trắng (`eb0f78e`), nâng cấp **Hybrid OpenFreeMap toàn Việt Nam khi online + PMTiles offline** + popup Mila hỏi GPS lần đầu (`2f8a8e8`). | [015/validation-report.md](../specs/015-park-map/validation-report.md), `PR #122–#126` |
| 14 | Stage 1 Đóng gói & `BUG-028` | Kiểm định toàn repo phát hiện 1 bug UI còn mở (`BUG-028` hộp thoại xóa gói bị cuộn lệch) và vài lệch đồng bộ README/tài liệu. | Đối chiếu rubric Stage 1, 27 bug thực tế và chính sách minh bạch dữ liệu. | Chỉ đạo vá dứt điểm `BUG-028` kèm E2E (`e239484`), cập nhật lại Excel/Test Report (`22cc8ba`), giữ nguyên 7 file nháp untracked và cấm AI tự bịa phản hồi người dùng thật. | `6fb0c09`, `e239484`, `22cc8ba` |

---

## 7. Hạn chế quan sát được của AI, Bài học kinh nghiệm & Cam kết Minh bạch Học thuật

### 7.1 Hạn chế quan sát được & Cách khắc phục

1. **Lệch đồng bộ tài liệu (Documentation Drift):** Khi tốc độ triển khai code nhanh qua nhiều PR liên tiếp (như đợt Park Map v1.1 → v1.6 hay đợt redesign M01/M02), AI thường cập nhật tốt code và spec chính nhưng bỏ sót số version/migration trong `README.md` và `docs/README.md`. → *Khắc phục:* Áp dụng bước repo-wide audit (`P11`) và kiểm tra tự động toàn bộ relative links trước mốc bàn giao.
2. **Mù ngữ cảnh vật lý & thiết bị thật:** AI không nghe được loa điện thoại (`0.85` vs `0.67`), không nhìn thấy ảnh ghép bị lệch mõm/mờ thân (`Đợt 4B`), không cảm nhận được ngón tay chạm màn 375 px hay cảm giác bị từ chối quyền GPS/camera trên iOS Safari. → *Khắc phục:* Duy trì kiểm thử thủ công nhiều vòng trên điện thoại iOS/Android thật (ghi nhận 29 bug thực tế trong [docs/test-cases-and-bug-log.xlsx](test-cases-and-bug-log.xlsx)).
3. **Sai lệch môi trường test & cache cục bộ:** Trên máy đa nhân chạy song song, Playwright dễ gặp timeout khi precache tăng lên ~5,8 MB hoặc nút đang chạy animation lơ lửng (`2d06672`), còn Vitest từng cache cũ `import.meta.glob` khi thêm icon SVG mới (`DV-5`, `DV-32`, `DV-102`). → *Khắc phục:* Tắt hiệu ứng lơ lửng ở môi trường Playwright, preload route lazy trong `beforeAll`, đặt `maxWorkers: 6` và chạy E2E ổn định với `--workers=2` (hoặc `--workers=1` cho `local-stack`).
4. **Sức mạnh tối đa khi kết hợp Spec-Kit chặt chẽ + Automated Guardrails:** Khi yêu cầu được khóa bằng 3 tầng thẩm quyền (`H0–H3` → `I1–I5` → `§13`) và mã hóa thành test tự động (`tokens.lint`, `no-presence-words`, `noDataEffect`, `sqlCatalog`, `pgTAP`), AI tăng tốc phát triển vượt bậc mà vẫn giữ sạch kiến trúc modular monolith xuyên suốt **386 commit và 112 PR merge**.

### 7.2 Cam kết Minh bạch Học thuật (Academic Integrity)

- Nhóm công khai đầy đủ mọi công cụ AI hỗ trợ phát triển đã dùng (Claude Code, Antigravity) kèm số liệu commit/trailer chính xác đến merge PR `#132`, đồng thời phân biệt rạch ròi với năng lực dịch thuật runtime trong sản phẩm (`gemini-3.5-flash-lite`).
- Mọi quyết định sản phẩm, kiến trúc, phê duyệt 25 Change Brief, ranh giới bảo mật cloud, 15 tọa độ thực địa Cúc Phương, kiểm duyệt hình ảnh/âm thanh/UI trên thiết bị thật và kiểm tra chéo phê duyệt 112 Pull Request đều do thành viên nhóm trực tiếp thực hiện và chịu trách nhiệm.
- Toàn bộ thành viên nhóm nắm vững bộ đặc tả (`docs/spec/`), mô hình dữ liệu (`data/`), kiến trúc mã nguồn (`src/`, `supabase/`) và sẵn sàng giải trình trực tiếp từng phần trong buổi đánh giá.
