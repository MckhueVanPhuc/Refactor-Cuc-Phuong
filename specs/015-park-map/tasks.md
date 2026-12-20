---

description: "Danh sách task triển khai Bản đồ VQG Cúc Phương (Park Map) trên màn du khách M01/M02"
---

# Tasks: Bản đồ VQG Cúc Phương (Park Map)

**Input**: Tài liệu thiết kế trong `specs/015-park-map/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [change-brief-CHG-MAP-2026-12-11-01.md](change-brief-CHG-MAP-2026-12-11-01.md), [spec-Map.md](../../docs/spec/spec-Map.md), [function-list-Map.md](../../docs/function%20list/function-list-Map.md)

**Tests**: **Có.** Mỗi Business Rule (`BR-MAP-01`…`05`) và Success Criterion (`SC-MAP-001`…`005`) đều có unit test hoặc E2E test tương ứng theo Constitution "Testing & Validation". Test được viết trước và phải FAIL trước khi cài đặt.

**Organization**: Task được nhóm theo User Story của [spec.md](spec.md) (`US1`…`US5`) để mỗi phần có thể cài đặt và kiểm chứng độc lập.

> **Ghi chú bàn giao cho người thực hiện trước khi chạy `speckit-implement`:**
> - ✅ [CHG-MAP-2026-12-11-01](change-brief-CHG-MAP-2026-12-11-01.md) đã được chủ dự án **APPROVED** (2026-12-11) và các tài liệu nền (`MVP-Scope.md`, `AGENTS.md`, `constitution.md` v2.3.0, `README.md`, `docs/README.md`) đã đồng bộ xong (`T001`).
> - ✅ **Việc 1 (`T001b`, xong 2026-12-13):** Lấy **danh sách điểm dừng** (`checkpointId` + tên VI/EN từ `api.active_journey_snapshots`, chỉ đọc; khớp theo mã theo OD-MAP-10) và tọa độ `lat`, `lng` do chủ dự án xác nhận để điền vào `docs/spec/spec-Map.md` §5.3 và `src/shared/map/checkpoints.ts`. Tọa độ tra từ OpenStreetMap được chủ dự án cho phép và xác nhận (OD-MAP-11); 2 điểm chưa có tọa độ tạm không hiển thị.
> - ✅ **Việc 2 (`T002`, xong 2026-12-13: `maplibre-gl` 6.20.0, `pmtiles` 4.5.0):** Xác nhận và cài 2 thư viện runtime `maplibre-gl` và `pmtiles` (pin version trong `package.json`, commit `package-lock.json`, cập nhật `docs/architecture/tech-stack.md`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: User story tương ứng (`US1`…`US5`)

## Path Conventions

- Core thuần (zero module/app imports): `src/shared/map/` (unit test đặt cạnh mã nguồn)
- Host & UI bản đồ: `src/app/map/` (unit/component test đặt cạnh mã nguồn)
- Tài nguyên offline tự host: `assets/map/` (emit ra `dist/assets/map/` qua plugin Vite để khớp rewrite rule của `vercel.json`) và `assets/icons/`
- E2E Playwright: `e2e/park-map.spec.ts`

---

## Phase 1: Setup & Governance Gate (Shared Infrastructure)

**Purpose**: Hoàn tất đồng bộ tài liệu nền sau khi Change Brief được duyệt, cài 2 thư viện, chuẩn bị asset bản đồ offline (PMTiles + glyphs tiếng Việt + style), design tokens và cấu hình Vite/Workbox.

- [X] T001 Đồng bộ tài liệu nền theo `CHG-MAP-2026-12-11-01` (APPROVED 2026-12-11): cập nhật `MVP-Scope.md` (§1, §3.8, §4 tách ngoại lệ GPS cục bộ, §6), `AGENTS.md` (§2, §3.1, §4), `.specify/memory/constitution.md` (`2.2.0 → 2.3.0`), `README.md`, `docs/README.md`
- [X] T001b **[Người thực hiện làm khi bắt đầu code]** Lấy danh sách điểm dừng (`checkpointId`, tên `vi`/`en` từ tuyến đã phát hành) và tọa độ `lat`, `lng` do chủ dự án xác nhận và điền vào `docs/spec/spec-Map.md` §5.3 (thay `[NEEDS CLARIFICATION]`) ✅ *Xong 2026-12-13: 17 điểm dừng ở `spec-Map.md` §5.3; 2 điểm chờ tọa độ (OD-MAP-11).*
- [X] T002 **[Người thực hiện làm khi bắt đầu code]** Xác nhận cài và pin phiên bản `maplibre-gl` và `pmtiles` trong `package.json`, commit `package-lock.json`, và cập nhật bảng công nghệ trong `docs/architecture/tech-stack.md` *(2026-12-13: `maplibre-gl` 6.20.0, `pmtiles` 4.5.0)*
- [X] T003 [P] Cắt file vector tile `assets/map/cuc-phuong.pmtiles` vùng VQG Cúc Phương (zoom 10–15/16, ~2–4 MB, bảo đảm chứa đủ 17 điểm dừng với lề an toàn) theo `specs/015-park-map/research.md` R-01, và ghi lại lệnh cắt + ngày snapshot OSM vào `specs/015-park-map/research.md`
- [X] T004 [P] Tự host bộ font chữ bản đồ hỗ trợ đầy đủ dấu tiếng Việt (`0-255.pbf`, `256-511.pbf`, `7680-7935.pbf`, `8192-8447.pbf`) tại `assets/map/glyphs/` và tạo `assets/map/style.json` (trỏ `/assets/map/...`, không chứa bất kỳ URL bên ngoài nào) (research R-02, R-03)
- [X] T005 [P] Tái sử dụng `leaf.svg`, `check.svg`, `close.svg`, `compass.svg` có sẵn trong `assets/icons/`, và tạo thêm 3 icon SVG tối giản (`map-bubble.svg`, `map-locate.svg`, `map-overview.svg`) trong `assets/icons/` theo design-system §7
- [X] T006 [P] Bổ sung design tokens cho Park Map (kích thước bong bóng, chấm báo điểm mới, màu chấm điểm chưa quét / đã quét / quầng sáng, chấm xanh GPS + vòng sai số, độ cao thẻ điểm dừng, `z-index`) vào `src/shared/ui/tokens.css`, kèm tắt thời lượng hiệu ứng sóng trong `@media (prefers-reduced-motion: reduce)` (research R-06)
- [X] T007 Cập nhật `vite.config.ts`: (a) thêm plugin `parkMapAssets()` chép `assets/map/**` vào `dist/assets/map/**` (cả dev middleware lẫn build, để tương thích rewrite `/((?!assets/).*)` của `vercel.json`); (b) tách chunk lazy `assets/map-[hash].js` cho `maplibre-gl`, `pmtiles` và overlay trong `src/app/map/`; (c) bổ sung `'assets/map/**/*.{pmtiles,pbf,json}'` vào `workbox.globPatterns`; (d) nâng `workbox.maximumFileSizeToCacheInBytes` lên `6 * 1024 * 1024`; giữ `runtimeCaching: []` (research R-02, R-05) *(2026-12-13: dev server của Vite đã tự phục vụ `assets/map/**` từ thư mục gốc — kể cả range request và đường dẫn có dấu cách — nên plugin chỉ chạy lúc build; quy tắc tên chunk `map` có hiệu lực khi có `import()` lazy ở T031, kiểm chứng ở T045)*

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Xây dựng toàn bộ logic thuần trong `src/shared/map/` (không import `src/modules/*` hay `src/app/*`), cùng kiểm thử kiến trúc và bảo vệ zero-data-effect.

**⚠️ CRITICAL**: Không story nào bắt đầu trước khi Phase 2 hoàn tất.

### Tests (viết trước, phải FAIL) ⚠️

- [X] T008 [P] Viết `src/shared/map/architecture.test.ts`: xác nhận không file nào trong `src/shared/map/` (trừ `*.test.*`) import `src/modules/` hay `src/app/`; các file trong `src/modules/` chỉ import `src/shared/map/index` (không import file nội bộ); và `src/modules/m02/architecture.test.ts` vẫn PASS (research R-04)
- [X] T009 [P] Viết `src/shared/map/noDataEffect.test.ts`: quét mã nguồn `src/shared/map/` và `src/app/map/` (trừ `*.test.*`) xác nhận không có ghi IndexedDB/Dexie (`.add`, `.put`, `.update`, `.delete`, `.transaction`), không gọi Supabase, không ghi tọa độ GPS vào `localStorage`/Sentry/analytics (BR-MAP-01, FR-MAP-012)
- [X] T010 [P] Viết `src/shared/map/matchVisits.test.ts`: kiểm tra `matchVisitedPointIds` khớp chính xác theo `checkpointId`, không phụ thuộc tên điểm dừng, bỏ qua `checkpointId` không có trong danh sách tĩnh (cảnh báo chỉ ở non-Production) (BR-MAP-03, OD-MAP-10)
- [X] T011 [P] Viết `src/shared/map/boundsAndDistance.test.ts`: kiểm tra `isInsideParkBounds` cho điểm trong Vườn vs điểm ngoài Vườn (Hà Nội), và `haversineMeters` + `formatApproxDistance` (VI/EN)
- [X] T012 [P] Viết `src/shared/map/visibility.test.ts`: kiểm tra `holdMapHidden` đếm tham chiếu nhiều nguồn (`dialog`, `scanner`, `mascotIntro`, `languageGate`) không nhả sớm khi còn nguồn khác giữ, và `isMapRouteAllowed` chặn `/admin`, `/admin/*`, `/scan` (FR-MAP-001)
- [X] T013 [P] Viết `src/shared/map/seenVisits.test.ts` và `src/shared/map/fabStorage.test.ts`: kiểm tra tập `seen` lưu theo `sessionId`, phát hiện điểm chưa xem đúng 1 lần, tự dọn khi đổi `sessionId`, kẹp `yRatio` an toàn và fallback khi `localStorage` bị lỗi (BR-MAP-04, FR-MAP-002)

### Implementation

- [X] T014 [P] Tạo `src/shared/map/matchVisits.ts` cài đặt `matchVisitedPointIds` theo T010 (research R-07)
- [X] T015 [P] Tạo `src/shared/map/bounds.ts` (`PARK_BOUNDS`, `PARK_CENTER`, `PARK_DEFAULT_ZOOM`, `isInsideParkBounds`) và `src/shared/map/distance.ts` (`haversineMeters`, `formatApproxDistance`) theo T011
- [X] T016 [P] Tạo `src/shared/map/visibility.ts` (`holdMapHidden`, `useMapHidden`, `isMapRouteAllowed`, `resetMapHiddenForTest`) theo T012
- [X] T017 [P] Tạo `src/shared/map/seenVisits.ts` và `src/shared/map/fabStorage.ts` theo T013 (research R-08)
- [X] T018 Tạo `src/shared/map/checkpoints.ts` khai báo schema Zod `ParkCheckpoint` và danh sách điểm dừng chính thức (`checkpointId`, tên `vi`/`en`, `lat`, `lng`) theo `spec-Map.md` §5.3 (BR-MAP-03) *(kèm `checkpoints.test.ts` so từng dòng với bảng §5.3; `MAPPED_CHECKPOINTS` chỉ gồm 15 điểm có tọa độ, OD-MAP-11)*
- [X] T019 Tạo `src/shared/map/pmtilesSource.ts` đăng ký giao thức `pmtiles://` với `maplibre-gl` bằng cách `fetch` cả file `/assets/map/cuc-phuong.pmtiles` một lần thành `Blob` → `new PMTiles(new FileSource(file))` và cache instance trong bộ nhớ (research R-02)
- [X] T020 Tạo public entry `src/shared/map/index.ts` xuất các hàm/kiểu dùng chung cho `src/app/map/` và các điểm gọi `holdMapHidden`

**Checkpoint**: Toàn bộ unit test trong `src/shared/map/` PASS; ranh giới kiến trúc sạch; chưa thay đổi UI ứng dụng.

---

## Phase 3: User Story 1 — Bong bóng kéo thả lấp ló & 2 chạm (Priority: P1) 🎯 MVP

**Goal**: Bong bóng bản đồ nổi nhẹ trên các màn du khách M01/M02, kéo thả 1 ngón hút mép, thu lấp ló sau 3 giây, áp dụng quy tắc 2 chạm khi lấp ló, và tự ẩn đúng ngữ cảnh.

**Independent Test**: Mở màn M01/M02 → thấy bong bóng → chờ 3s bong bóng thu một nửa vào mép → chạm 1 hiện đủ (chưa mở bản đồ) → chạm 2 gọi callback mở bản đồ; kéo thả hút về mép gần nhất và giữ sau reload; kiểm tra bong bóng ẩn ở `/admin`, `LanguageGate`, `MascotIntro`, camera QR và `Dialog`.

### Tests for User Story 1 ⚠️

- [X] T021 [P] [US1] Viết `src/app/map/MapBubble.test.tsx`: kiểm tra kéo > 8 px tính là kéo (không mở) và hút mép trái/phải; timer 3s thu lấp ló; chạm lần 1 khi lấp ló chỉ mở rộng + reset 3s; chạm lần 2 mở bản đồ; kéo từ lúc lấp ló di chuyển ngay; `Enter`/`Space` mở bản đồ; nhãn đọc VI/EN (US-MAP-01, FR-MAP-002…004)
- [X] T022 [P] [US1] Viết `src/app/map/ParkMapHost.test.tsx`: kiểm tra ẩn ở `/admin/*`, `/scan` và khi `holdMapHidden` đang bật; lỗi bên trong bản đồ bị `MapBoundary` chặn không làm vỡ trang (FR-MAP-001)

### Implementation for User Story 1

- [X] T023 [US1] *(2026-12-13: vị trí truyền qua tỷ lệ `--fab-x`/`--fab-y` trong một vùng kéo cố định; thêm viền giấy `--map-bubble-ring` để nổi trên nền rừng tối của M02; kiểm bằng Playwright: chạm thật qua CDP kéo không cuộn trang, hút mép, nhớ sau reload)* Tạo `src/app/map/MapBubble.tsx` và `src/app/map/MapBubble.module.css`: nút tròn SVG < 2 KB (`position: fixed`, không import `maplibre-gl`), Pointer Events `touch-action: none`, vùng kéo giới hạn giữa AppBar và TabBar tính `env(safe-area-inset-*)`, truyền vị trí qua biến CSS `--fab-y-pct` để pass `tokens.lint`, trạng thái lấp ló sau 3s, quy tắc 2 chạm, chấm báo góc khi `hasUnseenVisit === true` (research R-05, R-06)
- [X] T024 [US1] Tạo `src/app/map/MapBoundary.tsx` (ErrorBoundary cô lập lỗi WebGL/bản đồ) và khung `src/app/map/ParkMapHost.tsx` đọc `pathname`, ngôn ngữ (`useLanguagePreference` + `resolveDisplayLanguage`), `useMapHidden()` và render `MapBubble`
- [X] T025 [US1] Gắn `<ParkMapHost pathname={pathname} />` trong `src/app/App.tsx` ngang hàng với `<MascotHost />`
- [X] T026 [P] [US1] Tích hợp `holdMapHidden('dialog')` khi `open === true` trong `src/shared/ui/Dialog.tsx`
- [X] T027 [P] [US1] Tích hợp `holdMapHidden('scanner')` khi camera quét đang mở trong `src/modules/m02/scanner/QrScanner.tsx`
- [X] T028 [P] [US1] Tích hợp `holdMapHidden('mascotIntro')` khi overlay giới thiệu Mila đang mở trong `src/app/mascot/MascotIntro.tsx`
- [X] T029 [P] [US1] *(giữ ẩn cả lúc đang đọc lựa chọn ngôn ngữ đã lưu, tránh bong bóng chớp trên trang trắng)* Tích hợp `holdMapHidden('languageGate')` khi đang hiện màn chọn ngôn ngữ lần đầu trong `src/modules/m01/language/LanguageGate.tsx`

**Checkpoint**: Bong bóng hoạt động độc lập, pass `npm run lint` và toàn bộ test hiện có của M01/M02/M03/Mascot.

---

## Phase 4: User Story 2 — Màn bản đồ VQG Cúc Phương toàn màn hình (Priority: P1)

**Goal**: Chạm mở bong bóng sẽ nạp lazy màn bản đồ toàn màn hình dùng `MapLibre GL JS` + `PMTiles`, hỗ trợ cử chỉ tay, 3 nút điều khiển, đóng bằng nút Đóng / Esc / nút Back và giữ nguyên trạng thái màn cũ.

**Independent Test**: Chạm bong bóng mở bản đồ → bản đồ nền VQG Cúc Phương hiển thị trong `maxBounds`, không có nút `+/-`, có dòng `"© OpenStreetMap"`, La bàn chỉ hiện khi xoay, bấm Toàn cảnh thu về toàn Vườn, bấm nút Back điện thoại đóng bản đồ về đúng vị trí cuộn của màn trước.

### Tests for User Story 2 ⚠️

- [X] T030 [P] [US2] Viết `src/app/map/MapOverlay.test.tsx`: kiểm tra `role="dialog"`, đóng bằng nút Đóng / Esc / `popstate` (Back), không có nút `+/-`, nút La bàn ẩn khi `bearing === 0` và hiện khi `bearing !== 0`, nút Toàn cảnh gọi `fitBounds`, đổi VI/EN đổi nhãn ngay, hiện `"© OpenStreetMap"` (US-MAP-02, FR-MAP-005…007)

### Implementation for User Story 2

- [X] T031 [US2] Tạo `src/app/map/loadMapOverlay.ts` (lazy `import('./MapOverlay')` để `maplibre-gl` và `pmtiles` chỉ nằm trong chunk `map`) và `src/app/map/i18n.ts` chứa bộ copy song ngữ VI/EN đúng theo `docs/spec/spec-Map.md` §5.4 (`MSG-MAP-001`…`014`)
- [X] T032 [US2] *(2026-12-13: MapLibre 6 tìm worker theo `import.meta.url` nên worker được đóng gói qua `?worker&url` + `setWorkerUrl`; style/glyph URL đổi sang tuyệt đối bằng `transformRequest`)* Tạo `src/app/map/MapCanvas.tsx`: import `maplibre-gl/dist/maplibre-gl.css` trực tiếp từ `node_modules` (không copy vào `src/`), khởi tạo `maplibregl.Map` qua `ensurePmtilesProtocol()`, `style: '/assets/map/style.json'`, `maxBounds: PARK_BOUNDS`, tắt control `+/-`, bật `dragPan`, `touchZoomRotate`, `doubleClickZoom`, báo sự kiện `rotate` để bật/tắt nút La bàn, hiện thông báo `MSG-MAP-014` khi trình duyệt thiếu WebGL hoặc tải lỗi, và hủy sạch `map.remove()` khi unmount
- [X] T033 [US2] Tạo `src/app/map/MapOverlay.tsx` và `src/app/map/MapOverlay.module.css`: lớp phủ toàn màn hình (`role="dialog"`, `aria-modal="true"`), quản lý focus, nút Đóng, 3 nút điều khiển (**La bàn**, **Vị trí của tôi**, **Toàn cảnh**), dòng ghi nguồn `"© OpenStreetMap"` (bằng design tokens)
- [X] T034 [US2] *(2026-12-13: pushState giữ nguyên `history.state` của router như MascotIntro thay vì `{ parkMapOpen: true }`, để React Router không mất chỉ số lịch sử; host nạp lazy qua `loadHost.ts` để entry không đổi)* Kết nối `ParkMapHost.tsx` với `loadMapOverlay` và `window.history.pushState({ parkMapOpen: true }, '')` + listener `popstate` để nút Back đóng bản đồ mượt mà không làm mất màn cũ (research R-10)

**Checkpoint**: Mở/đóng bản đồ VQG Cúc Phương hoàn chỉnh, lazy-loaded, không lỗi WebGL/lint.

---

## Phase 5: User Story 3 — 17 điểm dừng tĩnh & hiệu ứng 1 lần ở QR đầu tiên (Priority: P1)

**Goal**: Hiển thị mọi điểm dừng có tọa độ trong 17 điểm của `spec-Map.md` §5.3 trên bản đồ, đọc lượt ghé M02 (read-only), khớp theo `checkpointId`, bật chấm báo + sóng 2–3 nhịp đúng 1 lần ở QR đầu tiên của mỗi điểm dừng, và mở thẻ điểm dừng khi chạm.

**Independent Test**: Bắt đầu phiên M02 → quét QR #1 của điểm dừng A → bong bóng hiện chấm báo → mở bản đồ thấy A sáng + dấu tích + sóng 2–3 nhịp rồi dừng, chấm báo tắt; quét QR #2 cùng điểm dừng A → bong bóng KHÔNG hiện chấm báo lại và mở bản đồ KHÔNG chạy lại sóng; chạm vào A mở thẻ hiện tên + `"Đã quét QR"` (không ghi "đã đến").

### Tests for User Story 3 ⚠️

- [X] T035 [P] [US3] Viết `src/app/map/MapPointCard.test.tsx`: kiểm tra thẻ điểm dừng hiện tên VI/EN, trạng thái `"Đã quét QR"` / `"Chưa quét"`, không chứa cụm từ bị cấm (`đã đến`, `tới nơi`), không có nút mở bài thuyết minh, hiện khoảng cách chim bay ước tính chỉ khi GPS đang bật (US-MAP-03, FR-MAP-008)
- [X] T036 [P] [US3] Bổ sung test trong `src/app/map/ParkMapHost.test.tsx`: kiểm tra khớp `CheckpointVisit.checkpointId` với danh sách tĩnh (đổi tên điểm dừng không làm mất khớp), chấm báo bật khi có visit mới và tắt sau khi mở bản đồ, quét liên tiếp 2 điểm mới cùng chạy sóng 1 lần, QR thứ 2 cùng checkpoint không kích hoạt lại sóng/chấm báo, không có phiên (hoặc phiên vừa tự đóng sau 24 giờ) thì không điểm nào sáng (BR-MAP-03, BR-MAP-04, SC-MAP-003)

### Implementation for User Story 3

- [X] T037 [US3] *(2026-12-13: khớp theo `checkpointId` của `CheckpointVisit` (OD-MAP-10), không cần `journeyCheckpoints`; chấm báo/sóng chỉ tính điểm có tọa độ)* Mở rộng `src/app/map/ParkMapHost.tsx`: đọc phiên đang chạy và lượt ghé qua `useRunningSession()` và `useSessionVisits(session?.sessionId)` (read-only), lấy `checkpointId` của các `CheckpointVisit`, tính `visitedPointIds`, `unseenPointIds` (qua `seenVisits.ts`) và đánh dấu đã xem khi bản đồ mở
- [X] T038 [US3] *(2026-12-13: nhãn tên vẽ bằng lớp chữ `park-point-labels` của MapLibre trong style.json để tự né va chạm — cụm trụ sở 4 điểm cách nhau ~100 m; chấm tròn vẫn là nút HTML cho trợ năng. `maxBounds` tính theo tỷ lệ màn (`overviewMaxBounds`) và PMTiles cắt lại từ zoom 9 để Toàn cảnh thấy trọn Vườn trên điện thoại dọc)* Mở rộng `src/app/map/MapCanvas.tsx` và `MapOverlay.module.css`: vẽ custom marker cho mọi điểm dừng có tọa độ (chấm tròn icon lá + nhãn tên ngắn VI/EN, không số thứ tự); đổi màu + dấu tích + quầng sáng cho `visitedPointIds`; chạy keyframe sóng lan 2–3 nhịp (hữu hạn, tự dừng) cho `pulsePointIds` và tắt hẳn animation khi `[data-motion="off"]` hoặc `prefers-reduced-motion: reduce` (FR-MAP-008…010)
- [X] T039 [US3] *(2026-12-13: spec §5.4 không có copy cho nút đóng thẻ → thẻ đóng khi chạm nền bản đồ hoặc Esc (Esc lần đầu đóng thẻ); chờ chủ dự án quyết nếu cần nút đóng riêng)* Tạo `src/app/map/MapPointCard.tsx` và tích hợp vào `src/app/map/MapOverlay.tsx` khi du khách chạm vào một điểm dừng (đóng thẻ khi chạm ra nền bản đồ hoặc chạm nút đóng thẻ)

**Checkpoint**: Đồng bộ tiến độ QR và hiệu ứng 1 lần hoạt động chuẩn xác; không ghi gì vào M02.

---

## Phase 6: User Story 4 — Định vị GPS cục bộ (Priority: P2)

**Goal**: Cho phép du khách chủ động bật GPS cục bộ trên màn bản đồ để xem chấm xanh vị trí hiện tại, khoảng cách ước tính tới điểm dừng, thông báo khi ở ngoài VQG Cúc Phương, dừng theo dõi khi đóng/ẩn và tuyệt đối không lưu/gửi tọa độ.

**Independent Test**: Mở bản đồ → thẻ trên cùng hiện `"Vị trí đang tắt · Bật vị trí"` (chưa gọi `geolocation`); bấm bật → với tọa độ trong VQG hiện chấm xanh + vòng sai số + khoảng cách ước tính trong thẻ điểm; với tọa độ ở Hà Nội giữ khung Vườn + báo ngoài khu vực VQG; từ chối quyền → báo ngắn, bản đồ vẫn dùng được; đóng bản đồ → `clearWatch` được gọi ngay.

### Tests for User Story 4 ⚠️

- [X] T040 [P] [US4] *(2026-12-13: viết cùng lúc với T041, không có bước FAIL trước; bù bằng mutation bỏ `clearWatch` → 3 test FAIL như mong đợi)* Viết `src/app/map/useGpsWatch.test.ts`: kiểm tra mặc định tắt (không gọi `navigator.geolocation`), bấm bật mới gọi `watchPosition`, gọi `clearWatch` khi đóng bản đồ hoặc `visibilitychange` ẩn trang, phân biệt trong/ngoài `PARK_BOUNDS`, xử lý đủ 3 lỗi (`PERMISSION_DENIED`, `POSITION_UNAVAILABLE`, `TIMEOUT`) (US-MAP-04, FR-MAP-011, FR-MAP-012)

### Implementation for User Story 4

- [X] T041 [US4] Tạo `src/app/map/useGpsWatch.ts` quản lý trạng thái GPS cục bộ chỉ nằm trong React state (không lưu storage, không log/Sentry) theo T040 (research R-09)
- [X] T042 [US4] *(2026-12-13: kiểm bằng Playwright `setGeolocation`: trong Vườn có chấm xanh + vòng sai số + "Cách ước tính 420 m"; Hà Nội báo MSG-MAP-008)* Tích hợp thanh trạng thái GPS (`"Vị trí đang tắt · Bật vị trí"` / trạng thái đang định vị / lỗi / ngoài khu vực VQG Cúc Phương), nút **Vị trí của tôi** (`flyTo` khi trong Vườn, giữ khung + báo ngắn khi ngoài Vườn), lớp chấm xanh + vòng sai số trên `MapCanvas.tsx`, và truyền khoảng cách ước tính xuống `MapPointCard.tsx`

**Checkpoint**: GPS cục bộ hoạt động đầy đủ, tiết kiệm pin và đảm bảo zero-PII.

---

## Phase 7: User Story 5 — 100% Offline & Không chậm trang đầu (Priority: P1)

**Goal**: Xác minh toàn bộ tài nguyên bản đồ (PMTiles, glyphs tiếng Việt, style, chunk `map`) có mặt trong Workbox precache sau lần mở đầu, chạy hoàn hảo khi tắt mạng (0 request ra domain ngoài) và không làm chậm trang đầu.

**Independent Test**: Build production (`vite build`) → kiểm tra manifest precache có đủ `cuc-phuong.pmtiles`, glyphs và chunk `assets/map-*.js`; chạy Playwright bật `context.setOffline(true)` sau lần tải đầu → mở bản đồ vẫn hiển thị mượt và không phát sinh request nào ra bên ngoài.

### Tests & Verification for User Story 5 ⚠️

- [X] T043 [P] [US5] *(viết cùng T019, 2026-12-13)* Viết `src/shared/map/pmtilesSource.test.ts` kiểm tra `ensurePmtilesProtocol` chỉ `fetch` `/assets/map/cuc-phuong.pmtiles` một lần duy nhất và tái sử dụng instance trong RAM (research R-02)
- [X] T044 [US5] *(2026-12-13: project Playwright `park-map` riêng, WebGL qua SwiftShader; PASS: canvas, 15 điểm, PMTiles `fromServiceWorker`, 0 request ngoài)* Viết `e2e/park-map.spec.ts` kịch bản offline trên `preview:e2e`: mở trang đầu có mạng chờ service worker active → bật `context.setOffline(true)` → chạm 2 lần mở bản đồ → xác nhận canvas bản đồ hiển thị, mọi điểm dừng có tọa độ ở §5.3 có mặt, và **0 request** gọi ra domain bản đồ bên ngoài (`SC-MAP-001`)
- [X] T045 [US5] *(2026-12-13: `map-[hash].js` 1,11 MB không bị entry import hay preload; đủ 6 file `assets/map/**` + chunk `map` + worker trong precache)* Kiểm tra output `npm run build`: xác nhận `assets/map-*.js` tách riêng khỏi entry chunk trang đầu và toàn bộ `assets/map/**` có mặt trong `dist/sw.js` precache manifest (`SC-MAP-005`)

**Checkpoint**: Bản đồ chạy 100% offline không cần sóng 4G và không phình bundle tải trang đầu.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Hoàn thiện bộ E2E bao phủ cả 5 User Stories, chạy toàn bộ CI, đo lại Lighthouse & CLS, kiểm thử thiết bị thật và lập báo cáo kiểm định.

- [X] T046 *(2026-12-14: 7 kịch bản trong `e2e/park-map.spec.ts`, 7/7 PASS; hộp thoại/camera kiểm bằng component test — DV-MAP-12)* Mở rộng `e2e/park-map.spec.ts` phủ trọn bộ kịch bản: kéo thả bong bóng + hút mép + nhớ vị trí sau reload, lấp ló sau 3s + 2 chạm, ẩn ở `/admin`/`LanguageGate`/`MascotIntro`/camera QR/`Dialog`, đóng bằng nút Back, quét QR #1 vs QR #2 cùng checkpoint (`SC-MAP-003`), và giả lập GPS (`context.setGeolocation`) trong Vườn / ngoài Vườn / từ chối quyền (`SC-MAP-004`)
- [X] T047 *(2026-12-14: `npm run ci` exit 0; E2E 205 pass, 1 chập chờn PASS khi chạy riêng — validation-report §1)* Chạy toàn bộ cổng kiểm tra tự động: `npm run ci` (`typecheck`, `lint` token, `test`, `build`) và `npm run e2e` — xác nhận 100% PASS không sửa test cũ để "cho qua"
- [ ] T048 *(2026-12-14: đo CDP cùng cấu hình báo cáo 2026-12-08 — CLS không đổi 0,059, FCP/LCP nhanh hơn; PSI Production trước gói đạt Mobile 95–98, điểm PSI riêng sau PR #126 tùy chọn đo lại — DV-MAP-04)* Đo lại Lighthouse Mobile trên bản build Production (`vite build` + `vite preview`): xác nhận điểm Performance không thấp hơn mức 94–97 hiện có và CLS không tăng (`SC-MAP-005`)
- [X] T049 *(đã thực hiện kiểm thử thủ công 2 vòng trên điện thoại thật Android Chrome & iOS Safari qua các đợt v1.1→v1.6, ghi nhận tại [docs/test-report.md](../../docs/test-report.md) & [docs/test-cases-and-bug-log.xlsx](../../docs/test-cases-and-bug-log.xlsx) `TC-MAP-01..08`, `BUG-023..026`)* Kiểm thử thủ công trên thiết bị thật (Android & iOS): kéo thả 1 ngón không cuộn trang, zoom/xoay 2 ngón, chạm 2 lần, chế độ máy bay + GPS ngoài trời; ghi nhận kết quả thực tế (hoặc `NOT RUN` nếu chưa có máy thật)
- [X] T050 Tạo `specs/015-park-map/validation-report.md` tổng hợp bằng chứng test, dung lượng precache/chunk thực đo, và cập nhật trạng thái hoàn tất vào `README.md` và `docs/README.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup & Governance Gate):** Bị chặn bởi 3 điều kiện mở cổng của chủ dự án (duyệt Change Brief, cung cấp tọa độ 17 điểm, duyệt cài `maplibre-gl` + `pmtiles`).
- **Phase 2 (Foundational):** Phụ thuộc Phase 1 (T002, T006) — **CHẶN** toàn bộ User Stories (Phase 3–7).
- **Phase 3 (US1 — Bong bóng):** Phụ thuộc Phase 2. Có thể giao như increment MVP đầu tiên.
- **Phase 4 (US2 — Màn bản đồ):** Phụ thuộc Phase 1 (T003, T004, T007), Phase 2 (T015, T019) và Phase 3 (T024).
- **Phase 5 (US3 — 17 điểm & QR 1 lần):** Phụ thuộc Phase 2 (T014, T017, T018) và Phase 4 (T032, T033).
- **Phase 6 (US4 — GPS cục bộ):** Phụ thuộc Phase 2 (T015) và Phase 4 (T032, T033); bổ sung khoảng cách cho Phase 5 (T039).
- **Phase 7 (US5 — Offline & Hiệu năng):** Phụ thuộc Phase 1 (T003, T004, T007) và Phase 4 (T033).
- **Phase 8 (Polish):** Phụ thuộc Phase 3–7 hoàn tất.

### Parallel Opportunities

```text
# Phase 1 song song sau T001–T002:
T003 (cắt PMTiles) || T004 (glyphs + style.json) || T005 (icon SVG) || T006 (tokens.css)

# Phase 2 tests song song:
T008 || T009 || T010 || T011 || T012 || T013

# Phase 2 implementation song song:
T014 || T015 || T016 || T017

# Phase 3 tích hợp tín hiệu ẩn song song:
T026 (Dialog) || T027 (QrScanner) || T028 (MascotIntro) || T029 (LanguageGate)

# Sau khi xong Phase 4 (US2):
Phase 5 (US3 — Điểm dừng & QR) || Phase 6 (US4 — GPS cục bộ) || Phase 7 (US5 — Offline verify)
```

---

## Implementation Strategy

### MVP First (Phase 1 → Phase 4)
1. Hoàn tất Phase 1 (duyệt baseline, asset offline PMTiles, tokens, Vite config) và Phase 2 (core thuần `src/shared/map/`).
2. Cài đặt Phase 3 (US1 — bong bóng kéo thả lấp ló) và Phase 4 (US2 — mở bản đồ nền VQG Cúc Phương).
3. Kiểm chứng độc lập bản đồ nền mở/đóng mượt và pass `npm run ci`.

### Incremental Delivery
4. Thêm Phase 5 (US3 — 17 điểm dừng, khớp theo `checkpointId`, sóng 1 lần ở QR đầu tiên, thẻ điểm dừng).
5. Thêm Phase 6 (US4 — định vị GPS cục bộ & thông báo ngoài vùng Vườn).
6. Kiểm định Phase 7 (US5 — 100% offline & bundle lazy) và Phase 8 (E2E toàn bộ, Lighthouse, thiết bị thật).
