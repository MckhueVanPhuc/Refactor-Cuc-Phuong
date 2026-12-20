# Validation report — 015 Park Map (Bản đồ VQG Cúc Phương)

Nền: `main` 9e07a49 (PR #120). Branch `feat/015-park-map`, 2026-12-13 → 2026-12-14. Spec: [spec-Map.md](../../docs/spec/spec-Map.md) v1.1; change brief [CHG-MAP-2026-12-11-01](change-brief-CHG-MAP-2026-12-11-01.md).

Đo trên máy phát triển (Windows 11, Node 24.15, Chromium của Playwright 1.64.1). Nhật ký kỹ thuật chi tiết từng phase nằm ở [research.md](research.md).

## 1. Kết quả cổng kiểm tra (T047, 2026-12-14)

| Cổng | Lệnh | Kết quả |
|---|---|---|
| Typecheck | `npm run typecheck` | PASS |
| Lint token | `npm run lint` | PASS — 865 |
| Unit/component | `npm run test` | PASS — 2 842 pass, 133 skip (208 file) |
| Build | `npm run build` | PASS — precache 123 mục, 5 767,79 KiB |
| `npm run ci` | 4 cổng trên | exit 0 |
| E2E | `npx playwright test --workers=2` | 205 pass, 46 skip, 1 fail chập chờn (`m02/mascot-visit.spec.ts` Q6 — PASS 3/3 khi chạy riêng). Lần chạy trước đó: 200 pass, 0 fail |
| E2E Park Map | `npx playwright test --project=park-map` | 7/7 PASS |

Mốc so sánh E2E: cùng máy, commit `cfe6ca5` (trước giao diện Park Map), mặc định worker: 175 pass, 24 fail (timeout khi chạy song song). Với mặc định worker bộ hiện tại cũng có ca timeout chập chờn; chạy 2 worker ổn định hơn.

## 2. Truy vết Success Criteria

| SC | Bằng chứng | Trạng thái |
|---|---|---|
| SC-MAP-001 Offline | `e2e/park-map.spec.ts` "SC-MAP-001": sau lần mở đầu, `setOffline(true)` + tải lại → mở bản đồ, canvas MapLibre, 15 điểm, `cuc-phuong.pmtiles` từ service worker (200), **0 request** ra domain ngoài | PASS |
| SC-MAP-002 2 chạm khi lấp ló | `MapBubble.test.tsx` (13 ca) + E2E "US-MAP-01": lấp ló sau 3 s, chạm 1 hiện đủ, chạm 2 mở; kéo hút mép trái, nhớ sau tải lại | PASS |
| SC-MAP-003 Sóng 1 lần ở QR đầu | `ParkMapHost.test.tsx` (4 ca IndexedDB giả) + E2E "SC-MAP-003": chấm báo → mở thấy sáng + sóng → hết chấm báo; ghi lại cùng `(phiên, điểm)` (QR #2) → không chấm báo, không sóng | PASS (E2E ghi IndexedDB trực tiếp — DV-MAP-11) |
| SC-MAP-004 GPS cục bộ | `useGpsWatch.test.ts` (12 ca) + `MapOverlay.test.tsx` (6 ca GPS) + E2E: mặc định tắt; trong Vườn chấm xanh + "Cách ước tính …"; Hà Nội → MSG-MAP-008; không quyền → báo ngắn, bản đồ vẫn dùng; đóng bản đồ/ẩn trang → `clearWatch`; `noDataEffect.test.ts` cấm ghi tọa độ ra storage/log/Sentry | PASS |
| SC-MAP-005 Hiệu năng | §3 bên dưới | PASS theo đo CDP; điểm Lighthouse 0–100 chưa đo (DV-MAP-04) |

Business rules: BR-MAP-01 (`noDataEffect.test.ts`: không Dexie write/Supabase/fetch ngoài PMTiles; chỉ đọc `m02/storage/readers`), BR-MAP-02 (GPS không dẫn tới check-in — không có đường gọi M02 writer), BR-MAP-03 (`matchVisits.test.ts`, khớp theo `checkpointId`), BR-MAP-04 (`seenVisits.test.ts`, ParkMapHost/E2E), BR-MAP-05 (bong bóng `position: fixed`; CLS không đổi §3).

## 3. Kích thước và hiệu năng (T045, T048)

| Hạng mục | Giá trị |
|---|---|
| `assets/map/cuc-phuong.pmtiles` | 1 333 205 B (z9–15, OSM 2026-12-12) |
| Glyphs Noto Sans Regular (4 dải) | 403 439 B |
| Chunk `map-[hash].js` (maplibre-gl + pmtiles + overlay) | ~1,11 MB, gzip ~303 KB — không bị entry import hay preload |
| Worker MapLibre | 556 KB |
| Host bong bóng `ParkMapHost-[hash].js` (lazy lúc khởi động) | 6,8 KB, gzip 3,2 KB |
| Precache tổng | 5 767,79 KiB (trước Park Map 3 994,7 KiB; +~3,3 MB — DV-MAP-06) |
| JS tải ở trang đầu (entry + modulepreload, gzip) | 198,5 KB (trước 199,2 KB) |

Đo cold load màn Danh mục, cùng cấu hình báo cáo hiệu năng 2026-12-08 (Pixel 7 412×915, CPU chậm 4×, Fast 3G 562 ms RTT ~1,44 Mbps), bản build MODE `fake`, `vite preview`, service worker chặn, median 5 lần × 2 vòng:

| | FCP | LCP | CLS | TBT | JS tải |
|---|---|---|---|---|---|
| Trước (`cfe6ca5`) | 3 656–3 676 ms | 7 980–8 004 ms | 0,059 | 129–139 ms | 295 KB |
| Sau (Park Map) | 2 704–2 728 ms | 7 480–7 484 ms | 0,059 | 135–145 ms | 291 KB |

CLS không tăng (bong bóng không gây dịch bố cục); FCP/LCP nhanh hơn nhờ nhóm chunk `app-shell`; TBT chênh trong sai số. CLS nền 0,059 có từ trước gói này.

## 4. Kiểm tra trên trình duyệt thật (Playwright, ngoài bộ test)

Bản build `vite preview`, Chromium SwiftShader, 390×844 cảm ứng: bản đồ offline có viền VQG, đường mòn, nhãn địa danh đủ dấu tiếng Việt; Toàn cảnh thấy trọn Vườn; 15 điểm, điểm đã quét có dấu tích + quầng sáng; nhãn điểm dừng không chồng nhau (lớp chữ MapLibre); thẻ điểm; GPS chấm xanh + vòng sai số; kéo bong bóng bằng chạm thật (CDP) không cuộn trang; viền giấy giúp bong bóng nổi trên nền rừng tối của M02.

## 5. Thiết bị thật (T049)

**NOT RUN** — chưa có máy Android/iOS. Cần kiểm: kéo 1 ngón không cuộn trang, zoom/xoay 2 ngón, chạm 2 lần, chế độ máy bay sau lần mở đầu, GPS ngoài trời trong Vườn.

## 6. Điểm lệch và việc chờ chủ dự án

| # | Mục | Trạng thái |
|---|---|---|
| DV-MAP-01 | Spec §5.4 không có copy cho nút đóng thẻ điểm dừng: thẻ đóng khi chạm nền bản đồ hoặc Esc (Esc lần đầu đóng thẻ) | Chờ quyết: cần nút riêng thì bổ sung nhãn vào spec |
| DV-MAP-02 | 2 điểm chưa có tọa độ (Dấu tích cây chò cổ thụ, Vách đá hóa thạch) không hiển thị (OD-MAP-11) | Chờ chủ dự án gửi tọa độ |
| DV-MAP-03 | `docs/design/design-system.md` chưa có mục kích thước/màu Park Map; token dựng từ token sẵn có, không thêm màu mới | Tài liệu dẫn xuất có nguy cơ stale |
| DV-MAP-04 | Điểm Lighthouse 0–100 chưa đo: cần PageSpeed Insights trên URL Production sau deploy, hoặc duyệt cài Lighthouse CLI (báo cáo hiệu năng §6 mục 6) | Chờ |
| DV-MAP-05 | Thiết bị thật (T049) | NOT RUN |
| DV-MAP-06 | Precache +~3,3 MB (OD-MAP-06 chấp nhận): service worker cài lâu hơn ở lần mở đầu; vài E2E chờ `serviceWorker.controller` có thể chạm timeout khi chạy song song | Ghi nhận |
| DV-MAP-07 | `vite.config.ts` thay đổi ngoài phạm vi bản đồ: `appShellClosure()` + `manifestTransforms` (precache theo app shell thay vì chỉ theo tên `m03-*`) và nhóm `codeSplitting` `app-shell` (`$initial`) | Cần review |
| DV-MAP-08 | E2E: locator `'EN'` thêm `exact: true` ở 4 file (khớp chuỗi con trúng "Open map") | Chủ dự án duyệt 2026-12-13 |
| DV-MAP-09 | Glyphs 403 KB > ước tính < 250 KB (R-03), chỉ giữ 1 kiểu chữ; PMTiles z9–15 thay vì 10–15/16 (Protomaps tối đa z15; Toàn cảnh điện thoại dọc cần ~z9,7) | Ghi nhận |
| DV-MAP-10 | R-10: `pushState` giữ `history.state` của router (như MascotIntro) thay vì `{ parkMapOpen: true }` | Ghi nhận |
| DV-MAP-11 | E2E SC-MAP-003 ghi phiên/lượt ghé vào IndexedDB trực tiếp: dữ liệu giả M02 dùng mã C1…C3 không có trên bản đồ; không thêm đường chỉ dành cho test vào danh sách điểm Production | Ghi nhận |
| DV-MAP-12 | Ẩn bong bóng khi có hộp thoại / camera quét: kiểm bằng component test (`Dialog.test`, `QrScanner.test`), chưa có E2E riêng | Ghi nhận |
| DV-MAP-13 | Rủi ro cache: `vercel.json` đặt `immutable` 1 năm cho `/assets/*`, file bản đồ dùng URL cố định — khi thay bản đồ nên đổi tên file | Ghi nhận |


## 7. Đợt kiểm chứng đồng bộ v1.2–v1.6 trên `main` (2026-12-20)

Kiểm chứng lại trên `main` @ `33e2def` (sau khi merge đầy đủ PR #122–#126: `OD-MAP-12..27` — bong bóng mờ tại chỗ, xóa khoảng trắng mép, một nguồn nhãn tiếng Việt, ảnh pin lưu offline, quét lại chạy sóng, điểm ngoài tuyến & điểm gần nhất, căn pin nằm trọn trên bottom sheet bằng `getContainer()`, nền Hybrid OpenFreeMap toàn Việt Nam + PMTiles Cúc Phương 100% offline, hộp thoại Mila hỏi bật GPS lần đầu & hướng dẫn bật quyền theo thiết bị iOS/Android):

| Cổng kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Typecheck | `npm run typecheck` | **PASS** (`exit 0`) |
| Lint token | `npm run lint` | **PASS** — **886 / 886** |
| Unit / Component | `npm run test` | **PASS** — **2 910 pass**, 133 skip (214/215 file) |
| Build PWA | `npm run build` | **PASS** — precache **130 mục (5 883,95 KiB)** |
| E2E Park Map (v1.6) | `npx playwright test --project=park-map --workers=1` | **PASS — 12 / 12 ca** (`SC-MAP-001` offline, `OD-MAP-20` ảnh pin offline, `US-MAP-01` kéo/mờ tại chỗ/1 chạm, `OD-MAP-14` pin trên bottom sheet ở `390×844` & `360×640`, `US-MAP-01.6` ẩn ở 5 ngữ cảnh, `US-MAP-02.2` nút Back, `SC-MAP-003` sóng QR, `SC-MAP-004` GPS Hybrid online/offline + hộp thoại Mila lần đầu ở cả trong app và `/q/Q1a`) |
| Kiểm thử thủ công trên điện thoại thật (`T049`) | Android Chrome & iOS Safari (Production) | **PASS** sau vòng Retest (`TC-MAP-01..08`, đã đóng `BUG-023..026` — xem [docs/test-report.md](../../docs/test-report.md) & [docs/test-cases-and-bug-log.xlsx](../../docs/test-cases-and-bug-log.xlsx)) |
