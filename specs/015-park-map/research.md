# Research & Technical Decisions — 015 Park Map

**Feature**: Bản đồ VQG Cúc Phương (`specs/015-park-map/`) | **Date**: 2026-12-11
**Source**: [spec-Map.md](../../docs/spec/spec-Map.md) v1.0, [change-brief-CHG-MAP-2026-12-11-01.md](change-brief-CHG-MAP-2026-12-11-01.md)

## Các quyết định kỹ thuật

| ID | Chủ đề | Quyết định | Lý do & Ràng buộc |
|---|---|---|---|
| **R-01** | Loại bản đồ & độ nét | Dùng **Bản đồ Vector** (`MapLibre GL JS` + `PMTiles` từ OpenStreetMap), không dùng ảnh vệ tinh cho chế độ offline | Dữ liệu vector vẽ bằng WebGL theo đúng mật độ điểm ảnh thiết bị (Retina/2x/3x), giữ độ nét 100% ở mọi mức zoom (overzooming từ maxzoom 15–16 lên zoom 19 vẫn sắc nét) trong khi dung lượng toàn Vườn (~222 km²) chỉ khoảng 2–4 MB (ảnh vệ tinh cần hàng trăm MB đến vài GB và bị tán rừng che lối đi). |
| **R-02** | Đọc PMTiles khi 100% Offline & Vercel rewrite | Đặt toàn bộ file bản đồ trong `assets/map/` và emit sang `dist/assets/map/` (URL `/assets/map/...`); tải `/assets/map/cuc-phuong.pmtiles` một lần bằng `fetch` → `Blob` → `new PMTiles(new FileSource(file))` trong bộ nhớ, đăng ký protocol `pmtiles://` | (1) `vercel.json` rewrite mọi URL ngoài `/assets/*` về `/index.html`, nên URL `/assets/map/...` tránh bị rewrite thành HTML mà không phải sửa `vercel.json` và khớp `AGENTS.md` §4 (`assets/`). (2) Workbox precache không phục vụ ổn định HTTP `206 Partial Content` (Range Request); đọc một lần từ precache rồi cache trong RAM giúp chạy offline 100% và mở lại tức thì. |
| **R-03** | Font chữ tiếng Việt & Style tự host | Tự host bộ glyph `.pbf` trong `assets/map/glyphs/` chỉ gồm các dải Unicode cần cho VI/EN (`0-255`, `256-511`, `7680-7935`, `8192-8447`) và `assets/map/style.json` (trỏ `pmtiles:///assets/map/cuc-phuong.pmtiles` và `/assets/map/glyphs/{fontstack}/{range}.pbf`), không chứa URL ngoài | Bảo đảm dấu tiếng Việt hiển thị đầy đủ khi mất mạng và 0 request ra domain bên ngoài (`SC-MAP-001`), tổng dung lượng glyph < 250 KB. Ranh giới VQG lấy từ lớp `boundary`/`national_park` trong PMTiles OSM. |
| **R-04** | Tách ranh giới kiến trúc | Core thuần đặt tại `src/shared/map/` (không import `src/modules/*` hay `src/app/*`); Host + UI đặt tại `src/app/map/`, gắn 1 lần trong `src/app/App.tsx` | Tuân thủ Constitution II; đọc `PlaySession` và `CheckpointVisit` từ M02 theo chế độ chỉ đọc (`useRunningSession`, `useSessionVisits`), độc lập hoàn toàn với công tắc `VITE_FEATURE_MASCOT`. |
| **R-05** | Hiệu năng trang đầu & Precache | Tách `MapBubble` (SVG < 2 KB, `position: fixed`) khỏi `MapOverlay` + `maplibre-gl` + `pmtiles` (lazy chunk `assets/map-[hash].js`); cập nhật `vite.config.ts` emit `assets/map/**` → `dist/assets/map/**` và đưa `assets/map/**/*.{pmtiles,pbf,json}` cùng chunk `map` vào precache với `maximumFileSizeToCacheInBytes: 6 MiB`, giữ `runtimeCaching: []` | Giữ điểm Lighthouse Mobile ≥ 94–97 và CLS = 0 (báo cáo hiệu năng 2026-12-08), đồng thời bảo đảm mọi khách đều tải ngầm sẵn tài nguyên bản đồ từ lần mở đầu (`OD-MAP-06`). |
| **R-06** | Tuân thủ `tokens.lint.test.ts` | Toàn bộ màu và kích thước UI bong bóng, chấm báo, thẻ điểm dừng, chấm GPS đặt trong `src/shared/ui/tokens.css`; vị trí kéo thả bong bóng truyền qua biến CSS tỷ lệ (`--fab-y-pct`) thay vì literal `px` trong `.tsx`; màu lớp vector nằm trong `assets/map/style.json`; CSS gốc của MapLibre import trực tiếp `maplibre-gl/dist/maplibre-gl.css` từ `node_modules` | `src/shared/ui/tokens.lint.test.ts` cấm mọi literal màu (`#hex`, `rgb(`, `hsl(`) và `px` khác `0` trong `.css`/`.tsx` ngoài `tokens.css`. |
| **R-07** | Khớp điểm dừng theo tên tiếng Việt | `normalizeCheckpointName(s)`: `s.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')` — giữ nguyên dấu tiếng Việt; so với `journeyCheckpoints[].checkpointName.vi` của phiên `DANG_DIEN_RA` | Phương án B không sửa DB/M03 (`OD-MAP-04`, `OD-MAP-05`); tên tiếng Việt trong M03 là duy nhất. Tên lệch không làm sáng chấm và chỉ `console.warn` ở bản build non-Production. |
| **R-08** | Hiệu ứng 1 lần ở QR đầu tiên | Lưu tập `checkpointKey` đã xem theo `sessionId` trong `localStorage` (`cpq.map.seenVisits.v1`); tự xóa key của phiên cũ khi có phiên mới | Vì M02 lưu tối đa 1 `CheckpointVisit` cho mỗi `(sessionId, checkpointId)`, chấm báo trên bong bóng và sóng 2–3 nhịp chỉ kích hoạt 1 lần duy nhất ở mã QR đầu tiên của mỗi điểm dừng (`OD-MAP-09`). |
| **R-09** | Quyền riêng tư GPS cục bộ | Mặc định tắt; chỉ gọi `navigator.geolocation.watchPosition` khi du khách bấm bật & bản đồ đang mở & tab visible; `clearWatch` khi đóng/ẩn; kiểm tra `isInsideParkBounds`; không lưu storage/log/Sentry | Tuân thủ `BR-MAP-02`, `FR-MAP-012`, `OD-MAP-08` và mục tiêu zero-PII của hệ thống. |
| **R-10** | Điều hướng Back & Trợ năng | Mở bản đồ đẩy 1 state (`history.pushState({ parkMapOpen: true }, '')`) và nghe `popstate` để nút Back đóng bản đồ; bong bóng + overlay dùng `role="dialog"`, `aria-modal="true"`, quản lý focus, chạm 2 lần để phóng to + nút Toàn cảnh thay cho `+/-` | Đáp ứng `FR-MAP-004`, `FR-MAP-005`, `OD-MAP-03` và WCAG 2.5.1 (Pointer Gestures). |

## Quy trình cắt file `cuc-phuong.pmtiles` (thực hiện một lần ở Phase 1)

- **Bounding box đề xuất (VQG Cúc Phương + vùng đệm):** `105.50,20.18,105.80,20.42` (tinh chỉnh lại khi nhận tọa độ 11 điểm chính thức để bảo đảm mọi điểm nằm gọn bên trong với lề an toàn).
- **Mức zoom cắt:** `minzoom = 10`, `maxzoom = 15` (hoặc `16` nếu kích thước sau nén ≤ 4 MB).
- **Công cụ:** `pmtiles extract <source-url-or-local-planet> assets/map/cuc-phuong.pmtiles --bbox=105.50,20.18,105.80,20.42 --maxzoom=15`.
- Sau khi cắt, ghi chính xác ngày snapshot OSM, lệnh đã chạy và dung lượng byte vào phần nhật ký của file này trước khi kết thúc Phase 1.

## Upstream có nguy cơ stale cần đồng bộ khi duyệt Change Brief

- `MVP-Scope.md` (§1, §3.8, §4 Won't về GPS, §6)
- `AGENTS.md` (§2, §3.1, §4)
- `.specify/memory/constitution.md` (minor bump `2.2.0 → 2.3.0`)
- `docs/architecture/tech-stack.md` (thêm `maplibre-gl` và `pmtiles` khi được duyệt cài)
- `README.md`, `docs/README.md`
