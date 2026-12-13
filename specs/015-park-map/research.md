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
| **R-07** | Khớp điểm dừng theo `checkpointId` *(cập nhật 2026-12-13, OD-MAP-10)* | `matchVisitedPointIds(visits, checkpoints)`: so khớp chính xác `CheckpointVisit.checkpointId` với `ParkCheckpoint.checkpointId` của danh sách tĩnh; không chuẩn hóa hay so tên | Phương án B không sửa DB/M03 (`OD-MAP-04`). `checkpointId` là mã ổn định của thư viện điểm dừng M03 (dùng chung giữa các tuyến) và đã có sẵn trong `CheckpointVisit`, nên đổi tên ở M03 không làm mất khớp. Mã không có trong danh sách tĩnh không hiển thị và chỉ `console.warn` ở bản build non-Production. Danh sách tĩnh lấy `checkpointId` + `checkpointName` từ `api.active_journey_snapshots` (chỉ đọc). |
| **R-08** | Hiệu ứng 1 lần ở QR đầu tiên | Lưu tập `checkpointKey` đã xem theo `sessionId` trong `localStorage` (`cpq.map.seenVisits.v1`); tự xóa key của phiên cũ khi có phiên mới | Vì M02 lưu tối đa 1 `CheckpointVisit` cho mỗi `(sessionId, checkpointId)`, chấm báo trên bong bóng và sóng 2–3 nhịp chỉ kích hoạt 1 lần duy nhất ở mã QR đầu tiên của mỗi điểm dừng (`OD-MAP-09`). |
| **R-09** | Quyền riêng tư GPS cục bộ | Mặc định tắt; chỉ gọi `navigator.geolocation.watchPosition` khi du khách bấm bật & bản đồ đang mở & tab visible; `clearWatch` khi đóng/ẩn; kiểm tra `isInsideParkBounds`; không lưu storage/log/Sentry | Tuân thủ `BR-MAP-02`, `FR-MAP-012`, `OD-MAP-08` và mục tiêu zero-PII của hệ thống. |
| **R-10** | Điều hướng Back & Trợ năng | Mở bản đồ đẩy 1 state (`history.pushState({ parkMapOpen: true }, '')`) và nghe `popstate` để nút Back đóng bản đồ; bong bóng + overlay dùng `role="dialog"`, `aria-modal="true"`, quản lý focus, chạm 2 lần để phóng to + nút Toàn cảnh thay cho `+/-` | Đáp ứng `FR-MAP-004`, `FR-MAP-005`, `OD-MAP-03` và WCAG 2.5.1 (Pointer Gestures). |

## Quy trình cắt file `cuc-phuong.pmtiles` (thực hiện một lần ở Phase 1)

- **Bounding box đề xuất (VQG Cúc Phương + vùng đệm):** `105.50,20.18,105.80,20.42` (tinh chỉnh lại khi nhận tọa độ 17 điểm chính thức để bảo đảm mọi điểm nằm gọn bên trong với lề an toàn). Tọa độ 15 điểm đã có nằm trong `lat 20.24510–20.38673`, `lng 105.51960–105.71715`; Bản Khanh chỉ cách mép tây ~2 km nên cần nới khung về phía tây khi cắt.
- **Mức zoom cắt:** `minzoom = 10`, `maxzoom = 15` (hoặc `16` nếu kích thước sau nén ≤ 4 MB).
- **Công cụ:** `pmtiles extract <source-url-or-local-planet> assets/map/cuc-phuong.pmtiles --bbox=105.50,20.18,105.80,20.42 --maxzoom=15`.
- Sau khi cắt, ghi chính xác ngày snapshot OSM, lệnh đã chạy và dung lượng byte vào phần nhật ký của file này trước khi kết thúc Phase 1.

## Upstream có nguy cơ stale cần đồng bộ khi duyệt Change Brief

- `MVP-Scope.md` (§1, §3.8, §4 Won't về GPS, §6)
- `AGENTS.md` (§2, §3.1, §4)
- `.specify/memory/constitution.md` (minor bump `2.2.0 → 2.3.0`)
- `docs/architecture/tech-stack.md` (thêm `maplibre-gl` và `pmtiles` khi được duyệt cài)
- `README.md`, `docs/README.md`

## Nhật ký nguồn tọa độ điểm dừng (T001b, 2026-12-13)

- `checkpointId`, tên VI/EN: chủ dự án cung cấp từ trang quản trị M03 (17 điểm thuộc 7 tuyến đang hoạt động).
- Tọa độ: chủ dự án cho phép agent tra cứu (thay quy tắc "không tự tra" ban đầu). Nguồn là OpenStreetMap qua Overpass API (`overpass-api.de`, snapshot `timestamp_osm_base` 2026-12-12T18:28:51Z), truy vấn mọi đối tượng có `name`/`name:vi` trong khung `20.15,105.45,20.45,105.85`. 13 điểm khớp OSM (ID node/way ghi ở `spec-Map.md` §5.3), chủ dự án xác nhận toàn bộ, kể cả 4 điểm độ tin cậy thấp (Bản Khanh, Rừng nguyên sinh cây Đăng, Trung tâm du khách, Vườn thực vật — vị trí đại diện, không phải tâm khu vực).
- Bảo tàng Cúc Phương và Chương trình Bảo tồn Thú ăn thịt và Tê tê: chủ dự án cung cấp tọa độ (làm tròn 5 chữ số thập phân, ~1 m).
- Dấu tích cây chò cổ thụ và Vách đá hóa thạch: chưa có tọa độ (OSM không có, chủ dự án chưa tìm được); tạm không hiển thị (OD-MAP-11).
- Ranh giới VQG có trong OSM: relation `15882261` (`boundary=national_park`) — dùng cho đường viền Vườn ở T003/T004.

## Nhật ký cắt PMTiles và glyphs (T003, T004 — 2026-12-13)

- **Công cụ:** `go-pmtiles` 1.31.2 (`go-pmtiles_1.31.2_Windows_x86_64.zip`, SHA-256 `a658baa4d7e55020aef6ca17bd9ff9faa1582671266b36f58c52db0ac8e785a1` khớp GitHub release), chạy ngoài repo.
- **Nguồn:** Protomaps Basemap daily build `https://build.protomaps.com/20261212.pmtiles` (schema v4.15.2; OSM replication `2026-12-12T04:00:00Z`; b3sum `9dbed4563f09fc3dd4c884f97ae648c9d06455f742426558a5160b070412b2b1`).
- **Lệnh:** `pmtiles extract https://build.protomaps.com/20261212.pmtiles cuc-phuong.pmtiles --bbox=105.47,20.18,105.80,20.42 --minzoom=10 --maxzoom=15`. Khung nới về tây từ `105.50` → `105.47` cho Bản Khanh (lng 105.5196). Protomaps chỉ có tới zoom 15 nên không cắt zoom 16; zoom 16–19 dùng overzoom (R-01).
- **Kết quả:** `assets/map/cuc-phuong.pmtiles` **1 270 315 byte** (989 tile, 9 lớp: `earth`, `water`, `landuse`, `roads`, `places`, `pois`, `boundaries`, `buildings`, `landcover`) — nhỏ hơn ước tính 2–4 MB.
- **Ranh giới Vườn:** Protomaps không giữ `kind=national_park`; VQG nằm trong lớp `landuse` với `kind=park` (z10: lng 105.472–105.738, lat 20.236–20.396). `style.json` vẽ viền từ `park`/`nature_reserve`/`protected_area`/`national_park`.
- **Glyphs:** Noto Sans Regular từ `protomaps/basemaps-assets` commit `028c18f713baecad011301ff7a69acc39bcc2ae7` (OFL, kèm `assets/map/glyphs/OFL.txt`), 4 dải `0-255`, `256-511`, `7680-7935`, `8192-8447`: **403 439 byte** — vượt ước tính < 250 KB ở R-03; chỉ giữ 1 kiểu chữ (bỏ Medium, ~410 KB) để không gấp đôi.
- **Style:** `assets/map/style.json` qua `validateStyleMin` của `@maplibre/maplibre-gl-style-spec` không lỗi; 0 URL ngoài (`pmtiles:///assets/map/cuc-phuong.pmtiles`, `/assets/map/glyphs/{fontstack}/{range}.pbf`); không dùng sprite (marker điểm dừng là HTML).
- **Build (T007):** `npm run build` chép đủ `dist/assets/map/**`; `dist/sw.js` precache 6 file bản đồ (`.pmtiles`, 4 `.pbf`, `style.json`; `OFL.txt` chỉ deploy, không precache); tổng precache 133 mục, 3 994,89 KiB (chưa gồm chunk `map`).
- **Rủi ro cache cần nhớ khi cập nhật bản đồ:** `vercel.json` đặt `Cache-Control: immutable` 1 năm cho `/assets/*`, mà file bản đồ dùng URL cố định (không hash). Service worker tải precache kèm `__WB_REVISION__` nên vẫn nhận bản mới; chỉ trình duyệt chưa có service worker mới có thể giữ file cũ trong HTTP cache. Khi thay `cuc-phuong.pmtiles`/`style.json`, cân nhắc đổi tên file (ví dụ thêm ngày snapshot) và cập nhật `style.json`.

## Nhật ký Phase 4 (T030–T034 — 2026-12-13)

- **Worker MapLibre 6:** bản ESM tìm `maplibre-gl-worker.mjs` cạnh file của nó (`import.meta.url`), sau khi bundle file đó không còn. `MapCanvas.tsx` import `maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url` (Vite đóng gói thành `assets/maplibre-gl-worker-[hash].js`, precache qua `**/*.js`) rồi `setWorkerUrl`.
- **Chunk:** `assets/map-[hash].js` 1 091 kB (gzip 303 kB, gồm maplibre-gl + pmtiles + overlay), CSS `MapOverlay-[hash].css` 73 kB; host bong bóng `ParkMapHost-[hash].js` 6,8 kB (gzip 3,2 kB) nạp lazy lúc khởi động; entry không chứa maplibre/pmtiles. JS tải ở trang đầu (entry + modulepreload): 206,2 kB gzip so với 199,2 kB trước Park Map.
- **Sửa chính sách precache (phát hiện khi thêm chunk `map`):** thêm một điểm `import()` làm bundler chia lại đồ thị chunk; 3 helper M03 mà router cần ngay (phân loại lỗi, abort, lỗi auth) bị tách thành chunk mang tên `m03-*` và bị `globIgnores: ['assets/m03-*']` loại khỏi precache trong khi `index.html` preload chúng → mở app lần đầu khi offline sẽ hỏng. `vite.config.ts` thêm plugin `appShellClosure()` (tập chunk entry import tĩnh, đệ quy, kèm CSS) và chuyển việc loại `m03-*` sang `manifestTransforms`, trừ chunk thuộc app shell. Sau sửa: mọi file `index.html` preload đều có trong precache; 42 file `m03-*` trong `dist`, chỉ 3 file app shell được precache (màn quản trị vẫn không precache — M03 R-24).
- **Kiểm bằng trình duyệt thật (bản build `vite preview`, Chromium SwiftShader):** canvas MapLibre dựng được, nhãn địa danh đủ dấu tiếng Việt từ glyphs tự host, viền VQG nét đứt, đường mòn ở zoom cao; nút Back đóng bản đồ, URL giữ nguyên; 0 request ra domain ngoài.

## Nhật ký Phase 5 (T035–T039 — 2026-12-13)

- **PMTiles cắt lại từ zoom 9:** `pmtiles extract https://build.protomaps.com/20261212.pmtiles cuc-phuong.pmtiles --bbox=105.47,20.18,105.80,20.42 --minzoom=9 --maxzoom=15` → **1 333 205 byte** (990 tile), SHA-256 `4b06a0df6b918ff92f071a9c4fb5462810e230d477ec663e4b979d8aaaee83ad`. Lý do: Toàn cảnh trọn Vườn trên màn 390 px cần zoom ~9,7; với `minzoom=10` MapLibre không có tile để vẽ. `PARK_MIN_ZOOM` = 9.
- **`maxBounds` theo tỷ lệ màn:** khóa bằng đúng khung dữ liệu làm điện thoại dọc không thu nhỏ được tới hết chiều ngang Vườn (cụm trụ sở nằm ngoài màn). `overviewMaxBounds(width, height, padding)` (Mercator, có test) = khung Vườn hợp với vùng thấy được khi `fitBounds`, tính lại khi `resize`.
- **Nhãn điểm dừng:** chuyển từ nhãn HTML sang lớp chữ `park-point-labels` (nguồn GeoJSON `park-points` trong style.json, MapCanvas `setData` theo ngôn ngữ) để MapLibre tự né va chạm; nhãn hiện từ zoom 12.
- **Kiểm bằng trình duyệt thật (bản build):** chấm báo bật khi có lượt ghé mới; mở bản đồ: 15 điểm, 2 vòng sóng ở 2 điểm mới, điểm đã quét có dấu tích + quầng sáng; chạm điểm mở thẻ "Tên / Chưa quét".

## Nhật ký Phase 7 — E2E toàn bộ và chia chunk (2026-12-13)

- **Mốc so sánh:** cùng bộ `npx playwright test` ở commit `cfe6ca5` (trước giao diện Park Map) trên máy này: 175 pass, 24 fail (timeout khi chạy song song — môi trường chập chờn). Chạy lại riêng các ca fail mới sau Park Map với 2 worker chỉ còn 2 ca fail ổn định do Park Map.
- **`language.spec.ts` V3:** `getByRole('button', { name: 'EN' })` khớp chuỗi con nên trúng cả bong bóng "Op**en** map" (MSG-MAP-001). Theo quyết định chủ dự án (2026-12-13): thêm `exact: true` cho 5 locator `'EN'` ở 4 file e2e (cùng cách `mascot-layout`, `scan`, `integration.local` đã làm).
- **`qr-link-chunks.spec.ts`:** thêm `import()` chunk `map` làm Rolldown tách vài module app shell (helper lỗi M03, provider Gợi ý tuyến) khỏi `index` thành chunk mang tên `m03-*`/`m01-*`; `/q/Q1a` tải chúng và test nhận diện "chunk màn" theo tên. Sửa ở bundler (chủ dự án chọn thử bundler trước khi sửa test): `codeSplitting.groups: [{ name: 'app-shell', test: /[\/]src[\/]modules[\/]/, tags: ['$initial'] }]` gom module `src/modules` mà entry import tĩnh vào chunk `app-shell`; test giữ nguyên và PASS. JS tải ở trang đầu: 198,5 kB gzip (trước Park Map 199,2 kB). Màn quản trị vẫn không precache (39 file `m03-*`, 0 trong precache); `appShellClosure()` giữ làm lưới an toàn.
- **Khung màn bản đồ khi đang nạp:** trace E2E cho thấy chạm mở xong bong bóng ẩn mà chunk `map` (~1 MB) chưa parse xong thì không có gì trên màn (`Suspense fallback={null}`). Thêm `MapOverlayShell` (chunk host): thanh tiêu đề + nút Đóng hiện ngay (MSG-MAP-002/003, `aria-busy`).
- **Test `park-map` chập chờn:** khi lấp ló, tâm bong bóng nằm đúng mép màn nên Playwright bấm vào tâm là bấm ra ngoài khung nhìn; test chạm vào nửa còn lộ như du khách. 4/4 PASS liên tiếp.
- **Precache nặng thêm ~3,3 MB** (PMTiles 1,3 MB, chunk `map` 1,1 MB, worker 0,5 MB, glyphs 0,4 MB; tổng 5,8 MB): service worker cài lâu hơn ở lần mở đầu (OD-MAP-06 chấp nhận); khi nhiều test chạy song song, vài test chờ `serviceWorker.controller` có thể chạm timeout 30 s (ví dụ `sync.spec.ts` V26 — PASS khi chạy riêng).

