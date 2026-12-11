# Change Brief CHG-PERF-2026-12-08-01 — Tối ưu ảnh cho lần tải đầu

| Trường | Nội dung |
|---|---|
| Change ID | CHG-PERF-2026-12-08-01 |
| Trạng thái | **APPROVED** (2026-12-08) |
| Người đề xuất | Agent, từ [báo cáo kiểm định hiệu năng 2026-12-08](../../docs/operations/performance-report-2026-12-08.md) §7.2 mục 3–4 |
| Người duyệt | Chủ dự án (chat 2026-12-08: "2. ok" cho việc nén logo và ảnh nền; chọn "Để nguyên" cho bong bóng Mila) |
| Loại thay đổi (runbook §4) | **Chỉ hình thức / hiệu năng.** Không đổi spec hành vi, contract, dữ liệu; không cần migration |
| Liên quan | design-system §4.3.2 (CLS 0), §7; AGENTS.md §4 (`assets/`: ảnh do người dùng cung cấp — bản tối ưu dựng từ chính ảnh đó, có duyệt) |

## 1. Vấn đề (đo 2026-12-08, Pixel 7, CPU chậm 4×)

- Lần đầu vào app (màn chọn ngôn ngữ): 805 KB; LCP 7,6 s (Fast 3G) / 26,4 s (Slow 3G); phần tử LCP là `logo-emblem.png` **480×412 px, 226 KB**, hiển thị rộng ≤ 144 px (màn chọn ngôn ngữ) hoặc cao 40 px (thanh app).
- Favicon cũng là `logo-emblem.png` 226 KB.
- Precache service worker lấy mọi `png`, gồm `icon.png` **568 KB** và `logo-emblem.png` **226 KB** không màn nào dùng.
- Ảnh nền JPG 189–286 KB mỗi ảnh; logo không có `width`/`height` → CLS 0,043 ở màn chọn ngôn ngữ.
- Bong bóng Mila gây CLS 0,077–0,275 ở Danh mục, Gợi ý tuyến, Chi tiết tuyến.

## 2. Quyết định

| # | Quyết định |
|---|---|
| D1 | Logo: `logo-emblem-gate.webp` (432×371, 29 KB) cho màn chọn ngôn ngữ; `logo-emblem-header.webp` (140×120, 9 KB) cho thanh app M01/M02. Có `width`/`height` trên thẻ ảnh. Logo WebP vào precache (offline vẫn có logo) |
| D2 | Favicon `favicon-48.png` (48×48, 4 KB) dựng từ `pwa-192.png` |
| D3 | Ảnh nền sang WebP chất lượng 0,6 (nằm dưới lớp phủ deep): `background_mobile` 1080×1920 → 900×1600 (286 → 136 KB), `background_recommend` (259 → 173 KB), `back_ground_2` (189 → 130 KB), `background_route_finished` (189 → 131 KB). Ảnh nền không vào precache (giữ như cũ; Vercel cache `/assets/*` 1 năm) |
| D4 | `icon.png`, `logo-emblem.png` ra khỏi precache (`globIgnores`) |
| D5 | Ảnh gốc giữ nguyên trong `assets/` làm nguồn. Bản tối ưu dựng bằng canvas của Chromium (Playwright có sẵn), không cài công cụ mới |
| D6 | Bong bóng Mila **giữ nguyên hành vi** (chủ dự án chọn); ghi ngoại lệ CLS trong design-system §4.3.2 |

## 3. Phạm vi file

| Đường dẫn | Nội dung |
|---|---|
| `assets/icons/logo-emblem-gate.webp`, `assets/icons/logo-emblem-header.webp`, `assets/icons/favicon-48.png`, `assets/background_mobile.webp`, `assets/background_recommend.webp`, `assets/back_ground_2.webp`, `assets/background_route_finished.webp` | Ảnh mới (dựng từ ảnh gốc) |
| `index.html` | Favicon |
| `vite.config.ts` | Precache: thêm logo WebP, bỏ `icon.png` và `logo-emblem.png` |
| `src/modules/m01/language/LanguageGate.tsx` + `.module.css`, `src/modules/m01/layout/VisitorLayout.tsx` + `.module.css`, `src/modules/m02/layout/FieldLayout.tsx` + `.module.css`, `src/modules/m02/content/ScanContent.module.css`, `src/modules/m02/end/EndPage.module.css` | Đổi đường dẫn ảnh, thêm `width`/`height` |
| `docs/design/design-system.md` | §4.3.2 ngoại lệ CLS của Mila; §7 quy ước ảnh WebP |

## 4. Kết quả đo lại (cùng điều kiện)

| Lần đầu vào app | Trước | Sau |
|---|---|---|
| Byte tải | 805 KB | **453 KB (−44%)** |
| LCP Fast 3G | 7,6 s | **5,3–5,5 s (−28%)** |
| LCP Slow 3G | 26,4 s | **18,3 s (−31%)** |
| CLS | 0,043 | **0** |
| Precache service worker | 3.128 KB | **2.351 KB (−777 KB)** |

LCP vẫn trên mục tiêu 2,5 s: phần còn lại chủ yếu là JS khởi động (FCP ~3,5 s trên Fast 3G); giảm tiếp cần tách code, ngoài phạm vi brief này.

### 4.1 Bổ sung 2026-12-11: SEO theo PageSpeed Insights

PSI trên Production (báo cáo hiệu năng §11): Hiệu suất Mobile 94–97, Desktop 100; SEO 83 do thiếu `meta description` và `/robots.txt` trả về trang HTML. Cùng loại thay đổi (không đổi hành vi):
- `index.html`: thêm `<meta name="description">`.
- `public/robots.txt` (mới): `User-agent: *`, `Disallow: /admin`.

## 5. Kiểm thử chấp nhận

1. Logo hiển thị nét ở màn chọn ngôn ngữ, thanh app M01 và M02 (màn 2× và 3×).
2. Ảnh nền màn chọn ngôn ngữ, Chi tiết tuyến, Gợi ý tuyến, nội dung điểm tham quan, scanner, màn kết thúc hiển thị như trước dưới lớp phủ.
3. Favicon hiện trên tab trình duyệt.
4. Offline: thanh app vẫn có logo.
5. `tsc`, lint token, unit test, E2E không đổi kết quả.
6. `GET /robots.txt` trên Production trả `text/plain`; PSI SEO = 100.
