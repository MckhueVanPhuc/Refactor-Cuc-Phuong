# Implementation Plan — Bản đồ VQG Cúc Phương (Park Map)

**Branch**: `015-park-map` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)
**Input**: [spec-Map.md](../../docs/spec/spec-Map.md) v1.0, [change-brief-CHG-MAP-2026-12-11-01.md](change-brief-CHG-MAP-2026-12-11-01.md)

## Goal Description

Bổ sung tính năng **Bản đồ VQG Cúc Phương** dạng bong bóng kéo thả lấp ló ở mép màn hình trên các màn du khách M01/M02, chạy **100% offline** bằng `MapLibre GL JS` + file vector tile `PMTiles` tự đóng gói (không gọi máy chủ bản đồ bên ngoài), hiển thị 17 điểm dừng tĩnh khớp theo `checkpointId` với tiến độ quét QR hiện có của M02, và cho phép du khách bật định vị GPS cục bộ trên thiết bị.

Kế hoạch chia thành **2 giai đoạn** theo quy trình spec-first ([AGENTS.md](../../AGENTS.md)):
1. **Giai đoạn 1 — Tài liệu chính thức & Baseline:** Hoàn tất duyệt Change Brief `CHG-MAP-2026-12-11-01`, đồng bộ `MVP-Scope.md`, `AGENTS.md`, `.specify/memory/constitution.md`, `docs/README.md`, `README.md`, và hoàn thiện `research.md`, `tasks.md` trong `specs/015-park-map/`.
2. **Giai đoạn 2 — Chuẩn bị Asset Offline & Triển khai Code:** Sau khi có đủ tọa độ 17 điểm và duyệt cài 2 thư viện, tiến hành tạo asset bản đồ offline, triển khai `src/shared/map/` + `src/app/map/`, gắn vào `App.tsx`, tích hợp tín hiệu ẩn, cập nhật `vite.config.ts` và chạy đầy đủ bộ test / kiểm định hiệu năng.

## User Review Required / Bàn giao cho người thực hiện

1. ~~**Duyệt thay đổi tài liệu nền (Giai đoạn 1):**~~ ✅ **ĐÃ DUYỆT & ĐỒNG BỘ (2026-12-11)** (`CHG-MAP-2026-12-11-01`, `MVP-Scope.md`, `AGENTS.md`, `constitution.md` v2.3.0, `README.md`, `docs/README.md`).
2. ✅ **[XONG 2026-12-13 — T001b] Điền danh sách tọa độ 17 điểm dừng:** Lấy `checkpointId` + tên VI/EN của điểm dừng từ `api.active_journey_snapshots` (chỉ đọc, OD-MAP-10) và vĩ độ (`lat`), kinh độ (`lng`) do chủ dự án xác nhận, rồi điền vào `docs/spec/spec-Map.md` §5.3 và `src/shared/map/checkpoints.ts`. Không tự đoán hay tra tọa độ.
3. ✅ **[XONG 2026-12-13 — T002: `maplibre-gl` 6.20.0, `pmtiles` 4.5.0] Duyệt & cài 2 thư viện runtime:** Xin xác nhận cài `maplibre-gl` và `pmtiles`, pin version trong `package.json`, commit `package-lock.json` và cập nhật `docs/architecture/tech-stack.md`.

## Constitution Check

*GATE: Rà soát theo [constitution.md](../../.specify/memory/constitution.md) v2.3.0 (đã cập nhật 2026-12-11 theo CHG-MAP-2026-12-11-01).*

| Principle | Kiểm tra | Trạng thái | Ghi chú |
|---|---|---|---|
| I. Spec-First Behavioral Authority | `docs/spec/spec-Map.md` v1.0 đã được đưa vào danh sách nguồn sự thật thứ 6 trong `constitution.md` v2.3.0 và `AGENTS.md` §3.1 | **PASS** | Đã hoàn tất 2026-12-11 (T001) |
| II. Module Ownership Boundaries | `src/shared/map/` không import `src/modules/*` hay `src/app/*`; `ParkMapHost` ở `src/app/map/` chỉ đọc M02 (`useRunningSession`, `useSessionVisits`), không ghi | **PASS** | Giữ nguyên trong `architecture.test.ts` (T008) và `noDataEffect.test.ts` (T009) |
| III. Minimal Diff & Traceability | Mọi yêu cầu truy vết rõ `US-MAP-*`, `FR-MAP-*`, `BR-MAP-*`, `MSG-MAP-*`, `SC-MAP-*`; chỉ chạm 4 điểm UI phát `holdMapHidden` | **PASS** | Thực hiện đúng phạm vi Change Brief |
| IV. Data Integrity & Immutability | Không sửa DB, schema `visitorDb`, `JourneySnapshot` hay `SessionSyncRecord`; không ghi dữ liệu nghiệp vụ | **PASS** | Khẳng định bởi T009 |
| V. Security & Authorization | Không secret, không backend mới, không PII; tọa độ GPS không lưu, không log, không gửi ra ngoài | **PASS** | Khẳng định bởi T009, T040 |
| VI. Offline Integrity & PWA Contract | Tài nguyên `/assets/map/**` và chunk `map` đi qua Workbox precache (không `runtimeCaching`), giữ update mode `prompt` và `vercel.json` không cần sửa | **PASS** | Khẳng định bởi T007, T044, T045 |
| VII. Simplicity & MVP Scope | `MVP-Scope.md` §3.8 đã thêm Park Map (Could) và §4 đã tách rõ ngoại lệ hiển thị vị trí GPS cục bộ (vẫn cấm GPS check-in/geofence/turn-by-turn/tracking) | **PASS** | Đã hoàn tất 2026-12-11 (T001) |

Gate: **PASS**. Sẵn sàng bàn giao để chạy `speckit-implement` (`T001b` và `T002` đã xong 2026-12-13).

## Architecture Overview

```mermaid
flowchart TB
    subgraph M02["M02 IndexedDB (Read-Only)"]
        PS[playSessions<br/>status = DANG_DIEN_RA<br/>journeyCheckpoints.checkpointName.vi]
        CV[checkpointVisits<br/>1 row / sessionId + checkpointId]
    end

    subgraph Shared["src/shared/map/ (Zero module/app imports)"]
        CP[checkpoints.ts<br/>17 static points]
        NM[matchVisits.ts<br/>exact checkpointId match]
        SV[seenVisits.ts<br/>localStorage: seen pulse & dot badge]
        VS[visibility.ts<br/>holdMapHidden: dialog/scanner/intro/gate]
        FB[fabStorage.ts<br/>localStorage: side & yRatio]
        PM[pmtilesSource.ts<br/>Fetch once -> Blob FileSource]
    end

    subgraph AppMap["src/app/map/ (Mounted once in App.tsx)"]
        HOST[ParkMapHost.tsx<br/>Reads M02 liveQuery + Lang]
        BUB[MapBubble.tsx<br/>Lightweight SVG FAB < 2 KB<br/>Drag, snap, 3s peek, 2-tap]
        OVL[MapOverlay.tsx - Lazy chunk 'map'<br/>MapLibre GL + GPS watch + Card]
    end

    PS --> HOST
    CV --> HOST
    CP --> NM
    NM --> HOST
    SV --> HOST
    VS --> HOST
    FB --> BUB
    HOST --> BUB
    BUB -- "2nd tap (lazy import)" --> OVL
    PM --> OVL
```

### Ràng buộc kỹ thuật cốt lõi
- **Độc lập với Mila:** Dùng bộ tín hiệu ẩn riêng (`holdMapHidden` trong `src/shared/map/visibility.ts`).
- **Tuân thủ `tokens.lint.test.ts`:** Không dùng literal màu (`#hex`, `rgb(`, `hsl(`) hay `px` khác `0` trong `.css`/`.tsx` ngoài `src/shared/ui/tokens.css`. Vị trí kéo thả truyền qua biến CSS tỷ lệ (`--fab-y-pct`). Màu vector map đặt trong `style.json`.
- **Giữ Lighthouse Mobile 94–97 & CLS = 0:** Bong bóng dùng `position: fixed`, SVG < 2 KB; `maplibre-gl` + `pmtiles` tách thành chunk lazy `assets/map-[hash].js` và được precache ngầm.
- **Offline PMTiles qua Workbox & Vercel rewrite:** `vercel.json` đang rewrite `/((?!assets/).*)` về `/index.html`, nên toàn bộ file bản đồ tĩnh đặt ở `assets/map/` và emit ra `dist/assets/map/` (URL `/assets/map/...`) để không bị Vercel rewrite thành HTML và không phải sửa `vercel.json`. `pmtilesSource.ts` tải `/assets/map/cuc-phuong.pmtiles` một lần bằng `fetch` → `Blob` → `FileSource` trong bộ nhớ để tránh lỗi range request (`206`) với Workbox precache.
- **CSS của MapLibre:** `maplibre-gl/dist/maplibre-gl.css` được import trực tiếp từ `node_modules` trong `MapCanvas.tsx` (không sao chép vào `src/` nên không vi phạm `tokens.lint.test.ts`).

## Proposed Changes

### Giai đoạn 1 — Tài liệu nền & Spec-Kit
- `[MODIFY]` `MVP-Scope.md`, `AGENTS.md`, `.specify/memory/constitution.md`, `docs/README.md`, `README.md`
- `[NEW]` `specs/015-park-map/research.md`, `specs/015-park-map/tasks.md` *(đã tạo)*

### Giai đoạn 2 — Asset Offline & Triển khai Code
1. **Dependencies & Assets:** cài `maplibre-gl`, `pmtiles`; cập nhật `docs/architecture/tech-stack.md`; tạo `assets/map/cuc-phuong.pmtiles` (zoom 10–15/16, ~2–4 MB), `assets/map/glyphs/**`, `assets/map/style.json`; tái sử dụng `leaf.svg`, `check.svg`, `close.svg`, `compass.svg` và tạo thêm `map-bubble.svg`, `map-locate.svg`, `map-overview.svg` trong `assets/icons/`; cập nhật `vite.config.ts` (emit `assets/map/**` → `dist/assets/map/**`, `globPatterns`, `maximumFileSizeToCacheInBytes: 6 MiB`, chunk `map`).
2. **Core logic (`src/shared/map/`):** `checkpoints.ts`, `matchVisits.ts`, `distance.ts`, `bounds.ts`, `visibility.ts`, `seenVisits.ts`, `fabStorage.ts`, `pmtilesSource.ts`, `index.ts`, `architecture.test.ts`.
3. **UI (`src/app/map/` & `tokens.css`):** `ParkMapHost.tsx`, `MapBoundary.tsx`, `MapBubble.tsx`, `MapOverlay.tsx`, `MapCanvas.tsx`, `MapPointCard.tsx`, `useGpsWatch.ts`.
4. **Tích hợp:** gắn `<ParkMapHost />` trong `src/app/App.tsx`; gọi `holdMapHidden` trong `Dialog.tsx`, `QrScanner.tsx`, `MascotIntro.tsx`, `LanguageGate.tsx`.

## Verification Plan

- **Tài liệu:** `git diff --check`, kiểm tra link và ID `spec-Map.md` / `function-list-Map.md`.
- **CI chuẩn:** `npm run ci` (`typecheck`, `lint` token, `vitest`, `vite build`).
- **E2E (`e2e/park-map.spec.ts`):** `npm run e2e` kiểm tra kéo thả/hút mép/3s lấp ló/2 chạm, ẩn theo ngữ cảnh, nút Back, **100% offline (`context.setOffline(true)` + 0 external map requests)**, **sóng & chấm báo chỉ 1 lần ở QR đầu tiên của mỗi checkpoint**, và GPS mock (`context.setGeolocation`: trong Vườn, Hà Nội ngoài Vườn, từ chối quyền).
- **Thủ công:** đo lại Lighthouse Mobile (không thấp hơn 94–97, CLS không tăng) và test thực tế trên Android/iOS ở chế độ máy bay.
