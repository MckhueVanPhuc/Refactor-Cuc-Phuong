# Change Brief CHG-MAP-2026-12-11-01 — Bản đồ VQG Cúc Phương (bong bóng bản đồ) trên màn du khách M01 và M02

| Trường | Nội dung |
|---|---|
| Change ID | CHG-MAP-2026-12-11-01 |
| Trạng thái | **APPROVED** (2026-12-11). Đã đồng bộ tài liệu nền (`MVP-Scope.md`, `AGENTS.md`, `.specify/memory/constitution.md`, `README.md`, `docs/README.md`). Còn 2 mục **để người thực hiện tự làm khi bắt đầu code**: (1) xin/điền danh sách tọa độ 11 điểm dừng, và (2) duyệt & cài 2 thư viện `maplibre-gl`, `pmtiles` |
| Người duyệt | Chủ dự án (duyệt trong chat 2026-12-11) |
| Ngày duyệt | 2026-12-11 |
| Loại thay đổi | Behavioral capability mới ([spec-Map.md](../../docs/spec/spec-Map.md) v1.0) + phạm vi code **chỉ frontend**. Không đổi hành vi, contract, entity, database hay dữ liệu của spec-M01, spec-M02, spec-M03 |
| Liên quan | [spec-Map.md](../../docs/spec/spec-Map.md) v1.0; [function-list-Map.md](../../docs/function%20list/function-list-Map.md); quyết định người dùng 2026-12-11 |

## 1. Source

[spec-Map.md](../../docs/spec/spec-Map.md) v1.0: `US-MAP-01`…`05`, `FR-MAP-001`…`013`, `BR-MAP-01`…`05`, `SC-MAP-001`…`005`, `OD-MAP-01`…`09`.

## 2. Current → New

| Hiện tại | Mong muốn |
|---|---|
| Du khách chỉ xem danh sách điểm dừng dạng chữ trên màn chi tiết tuyến / hành trình; không có bản đồ tương tác theo suốt hành trình | Bong bóng bản đồ kéo thả lấp ló xuất hiện trên mọi màn du khách M01/M02; chạm mở bản đồ VQG Cúc Phương chạy 100% offline |
| Không có hiển thị vị trí GPS cá nhân | Cho phép du khách chủ động bật GPS cục bộ trên thiết bị để thấy chấm vị trí và khoảng cách ước tính tới các điểm dừng; không lưu, không gửi đi, không check-in GPS |
| MVP-Scope §4 ghi chung "GPS tracking, geofence hoặc turn-by-turn navigation — Won't" | Tách rõ: vẫn cấm GPS check-in, geofence, chỉ đường từng bước và thu thập vị trí; cho phép hiển thị vị trí GPS cục bộ trên bản đồ tham khảo |

## 3. Phạm vi file dự kiến

### 3.1 Tài liệu nền (đã đồng bộ 2026-12-11)

- `docs/spec/spec-Map.md` (Behavioral baseline v1.0)
- `docs/function list/function-list-Map.md`
- `MVP-Scope.md` (§1, §3.8, §4 Won't tách ngoại lệ GPS cục bộ, §6)
- `AGENTS.md` (§2 phạm vi code, §3.1 nguồn sự thật thứ 6, §4 ownership)
- `.specify/memory/constitution.md` (minor bump 2.2.0 → 2.3.0)
- `README.md`, `docs/README.md`

### 3.2 Gói Spec-Kit và code (để người thực hiện làm khi bắt đầu code)

> **Lưu ý cho người thực hiện trước khi bắt đầu code (`speckit-implement`):**
> 1. **Lấy và điền danh sách tọa độ 11 điểm dừng** (tên tiếng Việt copy chính xác từ trang quản trị M03, tên tiếng Anh, `lat`, `lng`) vào `docs/spec/spec-Map.md` §5.3 và `src/shared/map/checkpoints.ts`. Không tự đoán hay tự tra tọa độ.
> 2. **Xác nhận và cài 2 thư viện runtime** `maplibre-gl` và `pmtiles` (pin version trong `package.json`, commit `package-lock.json`, và cập nhật `docs/architecture/tech-stack.md`).

- `specs/015-park-map/**`
- `docs/architecture/tech-stack.md` (bổ sung `maplibre-gl`, `pmtiles` sau khi cài)
- `assets/map/**` (file `cuc-phuong.pmtiles`, glyphs tiếng Việt, `style.json` — emit ra `dist/assets/map/**` để khớp rewrite của `vercel.json`), `assets/icons/**`
- `src/shared/map/**`, `src/app/map/**`, `src/app/App.tsx`, `src/shared/ui/tokens.css`, `vite.config.ts`, `package.json`
- Tín hiệu ẩn ngữ cảnh tại `Dialog.tsx`, `QrScanner.tsx`, `MascotIntro.tsx`, `LanguageGate.tsx`
- `e2e/park-map.spec.ts`

## 4. Explicit non-goals

- Không sửa database, Supabase migration, RPC, Edge Function, `JourneySnapshot` hay màn quản trị M03.
- Không check-in bằng GPS, geofence, chỉ đường từng bước, hoặc ghi/gửi tọa độ du khách.
- Không hiển thị trạng thái tạm đóng của điểm trên bản đồ.
- Không thêm nút thu phóng `+/-`.
- Không đưa Mila vào màn bản đồ.
