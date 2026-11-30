# Change Brief CHG-REC-2026-11-28-01 — Gợi ý tuyến chọn nhiều, trường "Hướng dẫn viên", "Đi theo đoàn"

| Trường | Nội dung |
|---|---|
| Change ID | CHG-REC-2026-11-28-01 |
| Trạng thái | **APPROVED** (2026-11-28). Được sửa spec-M01 lên v3.3, spec-M03 lên v3.8, spec-Mascot lên v1.11, đồng bộ tài liệu dẫn xuất, viết migration (local stack) và code theo §4 |
| Người đề xuất | Chủ dự án (chat 2026-11-28, kèm ảnh màn Gợi ý tuyến và trang kết quả hiện tại) |
| Người duyệt | Chủ dự án (chat 2026-11-28: "duyệt"). *Chủ dự án điền tên tài khoản nếu cần* |
| Ngày duyệt | 2026-11-28 |
| Loại thay đổi (runbook §4) | Behavioral change của [spec-M01](../../docs/spec/spec-M01.md) (v3.2 → v3.3), [spec-M03](../../docs/spec/spec-M03.md) (v3.7 → v3.8), [spec-Mascot](../../docs/spec/spec-Mascot.md) (v1.10 → v1.11). **Có đổi contract và dữ liệu**: thêm thuộc tính `guideTags` của Route, đổi enum `groupTags`, đổi input của RecommendationContext. Cần migration (local stack, rồi người vận hành cloud áp lên Shared Backend) |
| Liên quan | [CHG-MASCOT-2026-11-25-06](../005-visitor-mascot/change-brief-CHG-MASCOT-2026-11-25-06.md) (mỗi màn M01 có câu riêng, MAS-B-090); BR-M01-003, BR-M03-C12 |

## 1. Source

Chủ dự án, chat 2026-11-28:

1. Bấm "Đổi tiêu chí" quay lại màn Gợi ý tuyến thì Mila chỉ đứng, không nói; chạm Mila mới nói. Vào màn bằng cách khác thì nói như cũ.
2. Du khách chưa rõ mình thích gì: cho chọn nhiều ý trong một trường, hoặc bỏ trống trường.
3. Chạm lại ý đã chọn để bỏ chọn; thêm nút bỏ chọn tất cả.
4. Đối tượng: "Cần đi dễ dàng" → "Đi theo đoàn".
5. Thêm trường "Hướng dẫn viên": Cần hướng dẫn viên / Tự tham quan.
6. Đổi hai câu của Mila ở màn này.

## 2. Current → New

| Hiện tại | Mới |
|---|---|
| Phải chọn đúng một ý ở mỗi trường trong ba trường (BR-M01-003); thiếu thì không chạy so khớp | Mỗi trường chọn **0..N** ý. Trong một trường: **HOẶC**; giữa các trường: **VÀ**; trường bỏ trống: không lọc theo trường đó. Bỏ trống cả bốn trường: trả **mọi tuyến chọn được** |
| Chạm ý khác trong cùng trường thì đổi ý; không bỏ chọn được | Chạm ý chưa chọn: thêm; chạm ý đang chọn: bỏ |
| Không có nút đặt lại | Nút chữ phụ **"Bỏ chọn tất cả"** / EN **"Clear all"**, ngay trên "Xem tuyến phù hợp", chỉ hiện khi có ít nhất 1 ý được chọn |
| Ba trường: Thời gian, Đối tượng, Trải nghiệm | Bốn trường, thêm **Hướng dẫn viên** sau Trải nghiệm |
| `GROUP_CAN_DE_DANG` "Cần đi dễ dàng" (người cần tuyến dễ) | **Nghỉ**. Thêm `GROUP_DI_THEO_DOAN` "Đi theo đoàn" / EN "With a tour group". Mã cũ không dùng lại |
| Lưu nháp bị chặn khi `difficulty = KHO` đi cùng `GROUP_GIA_DINH_CO_TRE` hoặc `GROUP_CAN_DE_DANG` | Chỉ chặn `KHO` + `GROUP_GIA_DINH_CO_TRE`. `GROUP_DI_THEO_DOAN` gắn được với mọi độ khó |
| BR-M03-C12: "No new tag groups in MVP" | Thêm nhóm thứ tư `guideTags` (xem D4) |
| Bước 3 của editor tuyến tên "Nhãn" (screen spec ghi "Nhóm khách và trải nghiệm") | **"Nhãn gợi ý tuyến"** (chủ dự án chọn 2026-11-28); screen spec SCR-M03-002 sửa cho khớp |
| Mỗi lần mở form, Mila nói MSG-MAS-010 | Quay lại từ trang kết quả (link "Đổi tiêu chí", hoặc nút Back / cử chỉ quay lại của trình duyệt): Mila đứng ở DOCK, **không bong bóng**; chạm Mila thì nói theo MAS-B-090 như hiện có. Vào từ nơi khác (Danh mục tuyến, màn kết quả chuyến đi, mở link trực tiếp): nói MSG-MAS-010 như cũ |
| MSG-MAS-010 "Bạn có bao lâu, đi cùng ai, thích gì? Chọn mỗi nhóm một ý nhé." | "Bạn có bao lâu, đi cùng ai, thích gì? Để mình gợi ý cho nhé!" / EN "How long do you have, who's coming, what do you enjoy? Let me suggest some routes!" |
| MSG-MAS-015 "Chọn đủ ba mục rồi bấm Xem tuyến phù hợp nhé." | "Chọn xong các mục rồi bấm "Xem tuyến phù hợp" nhé!" / EN "Done choosing? Tap "Show matching routes"!" |

## 3. Quyết định đã chốt (2026-11-28)

| # | Quyết định |
|---|---|
| D1 | Logic so khớp: route khớp khi, với **mỗi** trường có ít nhất một ý được chọn, tập tag của route ở trường đó **giao khác rỗng** với tập ý đã chọn. Thời gian: route luôn có đúng một `timeTag` nên là "thuộc tập đã chọn". Không chấm điểm, không xếp hạng, không tự nới tiêu chí (giữ phần còn lại của BR-M01-003). Kết quả 0 tuyến: giữ khối rỗng hiện có ("Đổi tiêu chí", "Xem tất cả tuyến") |
| D2 | ~~Trang kết quả hiện chip của mọi ý đã chọn~~ — **thay 2026-11-28**: chủ dự án bỏ hẳn dãy chip tiêu chí ở trang kết quả (PR #92, đã lên `main`); "Đổi tiêu chí" mở lại form với lựa chọn còn nguyên |
| D3 | "Đối tượng" có ba ý: Cá nhân/người lớn, Gia đình có trẻ nhỏ, **Đi theo đoàn** |
| D4 | Thuộc tính mới của Route `guideTags`: Array&lt;Enum(`GUIDE_CO_HUONG_DAN_VIEN`, `GUIDE_TU_THAM_QUAN`)&gt;, **bắt buộc ít nhất một giá trị khi xuất bản**, giá trị không trùng, giống `groupTags`/`experienceTags`. Nghĩa: `GUIDE_CO_HUONG_DAN_VIEN` = tuyến đi được cùng hướng dẫn viên; `GUIDE_TU_THAM_QUAN` = tuyến tự đi được. Tuyến bắt buộc có hướng dẫn viên chỉ gắn giá trị đầu; tuyến dễ gắn cả hai. Nhãn cho du khách: "Cần hướng dẫn viên" / "Tự tham quan" (EN "With a guide" / "Self-guided"). Nhãn cho cán bộ ở editor (bước 3): "Đi cùng hướng dẫn viên" / "Tự tham quan được" kèm gợi ý ngắn về nghĩa |
| D5 | Dữ liệu hiện có (phương án (a) của chủ dự án): migration **gán cả hai giá trị `guideTags`** cho mọi revision tuyến hiện có, kể cả revision `PHAT_HANH` đang chạy, để không tuyến nào biến khỏi kết quả lọc. Repo không được chứa định danh production (AGENTS.md §6), nên migration không nhắm từng tuyến. Sau khi áp migration, cán bộ bỏ "Tự tham quan được" ở **Chinh phục Đỉnh Mây Bạc** và **Xuyên rừng Bống – Bản Khanh** (bắt buộc có hướng dẫn viên) rồi xuất bản lại |
| D6 | Migration gỡ `GROUP_CAN_DE_DANG` khỏi mọi revision tuyến. Theo dữ liệu đọc ngày 2026-11-25, tuyến đang hoạt động duy nhất mang tag này là **Khu Cổng vườn** (còn hai tuyến đã lưu trữ). Mọi tuyến này còn ít nhất một group tag khác nên vẫn hợp lệ. Cán bộ xem lại Khu Cổng vườn có hợp "Đi theo đoàn" không |
| D7 | D5 và D6 sửa nội dung của revision `PHAT_HANH` đã đóng băng (spec-M03 §6.3). Đây là **ngoại lệ một lần** do chủ dự án duyệt trong brief này, chỉ cho hai trường `groupTags` và `guideTags`; không tạo revision mới, không ghi nhật ký thay đổi nội dung, `activeContentVersion` giữ nguyên |
| D8 | `RecommendationContext` vẫn là state tạm trong bộ nhớ (HC-007), không lên URL, không lưu; đổi thành bốn tập giá trị. Quay lại form vẫn giữ các ý đã chọn |
| D9 | Thứ tự triển khai: migration trên Shared Backend **trước**, frontend sau. Frontend M01 chấp nhận route chưa có `guideTags` (coi như rỗng: không khớp khi trường Hướng dẫn viên có ý được chọn, khớp khi trường bỏ trống) và bỏ qua giá trị tag lạ thay vì loại cả route, để không vỡ trong lúc chuyển giao |
| D10 | Icon của trường Hướng dẫn viên: vẽ SVG mới vào `assets/icons/` theo design-system §7 (người dùng cho phép 2026-11-10) |

## 4. Phạm vi file được phép

| Đường dẫn | Nội dung |
|---|---|
| `docs/spec/spec-M01.md` | v3.3: §1, US-M01-02, §4.2, Published Route input (`groupTags`, `guideTags`), BR-M01-003, §6 RecommendationContext, §8 SC-M01-002, change notes |
| `docs/spec/spec-M03.md` | v3.8: Route fields, nhãn tag, BR-M03-C12, editor bước 3, Published Route contract, §6.3 (ghi ngoại lệ D7), change notes |
| `docs/spec/spec-Mascot.md`, `docs/mascot/MASCOT_BEHAVIOR_MATRIX.md`, `docs/mascot/*dialogue*` | v1.11: MAS-B-010 im lặng khi quay lại từ kết quả, MSG-MAS-010, 015 |
| `screens/screen-spec/M01/screen-spec-SCR-M01-002.md`, `screens/screen-spec/M03/screen-spec-SCR-M03-002.md` | Phần tử, bảng copy, tương tác |
| `data/01…08`, `data/06-physical-schema.md` | Route: `guideTags`; enum `groupTags`; DAC liên quan |
| `docs/function list/`, `docs/architecture/` | Đồng bộ mô tả nếu nhắc ba nhóm tag hoặc "Cần đi dễ dàng" |
| `specs/007-recommend-filters/**` | Brief này, plan, tasks, validation |
| `specs/001-…/contracts`, `specs/003-…/contracts/publication-public-contract.md`, `specs/003-…/data-model.md` | Contract dẫn xuất |
| `supabase/migrations/` (file mới), `supabase/tests/` | Validation trigger, `check_required`, kiểm mâu thuẫn tag, nhãn tag trong nhật ký, view `published_routes` thêm `guide_tags`, backfill D5–D6. Chỉ chạy trên local stack; lệnh áp cloud do người vận hành chạy |
| `src/shared/contracts/**`, `src/modules/m01/{recommendation,i18n}/**`, `src/modules/m03/{route-admin,editor,validation,contracts,messages}/**`, `src/shared/mascot/**`, `src/app/mascot/**`, `assets/icons/` | Code, test, icon |
| `e2e/**` | Test liên quan |

## 5. Impact dimensions

| Chiều | Tác động |
|---|---|
| Entity Route | Thêm `guideTags`; enum `groupTags` đổi một giá trị |
| Contract M03 → M01 (Published Route) | Thêm `guideTags`; `groupTags` có giá trị mới. Cả hai spec định nghĩa giống nhau |
| RecommendationContext | Một giá trị mỗi nhóm → tập 0..N mỗi nhóm, bốn nhóm |
| Rule | BR-M01-003 (so khớp), BR-M03-C12 (nhóm tag, mâu thuẫn tag) |
| Screen | SCR-M01-002 form và kết quả; SCR-M03-002 editor tuyến bước 3 |
| Mascot | MAS-B-010 có điều kiện im lặng; MSG-MAS-010, 015 đổi chữ |
| Dữ liệu cloud | Backfill một lần (D5–D7). Hai tuyến cần cán bộ sửa sau migration (D5), một tuyến cần xem lại (D6) |
| M02, JourneySnapshot, session intake, báo cáo | Không đổi |

## 6. Không thay đổi

`timeTags` và cách M03 suy ra từ `durationMin`; `experienceTags`; chặn `KHO` + `GROUP_GIA_DINH_CO_TRE`; Danh mục tuyến; thẻ tuyến; chi tiết tuyến; gói tải trước; handoff; M02.

## 7. Rủi ro chấp nhận

- Từ lúc áp migration tới khi cán bộ sửa hai tuyến ở D5, hai tuyến bắt buộc hướng dẫn viên vẫn hiện khi du khách chọn "Tự tham quan".
- Nghĩa cũ "người cần tuyến dễ" không còn tag riêng; du khách dựa vào độ khó trên thẻ tuyến.
- Chọn nhiều ý trong cùng trường mở rộng kết quả (HOẶC), nên có thể ra tuyến chỉ hợp một trong các ý đã chọn.

## 8. Kiểm chứng (2026-11-28)

| Kiểm | Kết quả |
|---|---|
| `npm run ci` (typecheck, token lint, unit, build) | PASS |
| pgTAP trên local stack (`supabase test db`, 14 file) | PASS |
| Chuyển dữ liệu D5–D7 trên local: reset về migration trước, chèn revision kiểu cũ (một bản PHAT_HANH, hai bản nháp), áp migration | Đúng: gỡ `GROUP_CAN_DE_DANG` giữ thứ tự, gán cả hai `guideTags`, `concurrencyRevision` và `lastEditedAt` không đổi, trigger bật lại |
| e2e M01, M02, M03 (mock) | PASS (sau khi cập nhật mascot-revisit, motion-press) |
| Áp migration trên Shared Backend, kiểm `published_routes` có `guide_tags` | Chờ người vận hành (§9) |

## 9. Triển khai (người vận hành cloud chạy; agent chỉ soạn lệnh)

Cập nhật sau audit tổng thể 2026-11-30. Lô này gồm migration `20261128090000_rec_01_guide_tags_group_di_theo_doan.sql` và frontend của CHG-REC-2026-11-28-01, CHG-CARD-2026-11-30-01 (PR #91). Không có Edge Function, secret hay cấu hình Supabase nào đổi.

**Thứ tự bắt buộc (D9): database trước, frontend sau.** Frontend mới đọc cột `guide_tags`; lên trước thì danh mục tuyến không tải được. Frontend cũ chỉ đọc các cột liệt kê sẵn nên vẫn chạy bình thường sau khi áp migration (audit đã kiểm).

**Trong lúc làm (từ bước 2 tới hết bước 6) cán bộ không sửa tuyến trong trang quản trị**: trang quản trị bản cũ lưu tuyến sẽ làm mất nhãn Hướng dẫn viên.

### Bước 0. Kiểm máy chạy lệnh

```powershell
npx supabase --version            # đã kiểm với 3.4.0
npx supabase projects list        # dự án "cuc-phuong-quest" phải có "linked": true
```

### Bước 1. Sao lưu phần dữ liệu sẽ bị sửa (SQL editor của Supabase, chỉ đọc)

Migration chỉ sửa cột `content` của các revision tuyến. Chạy câu dưới, bấm **Export → CSV**, lưu file (ví dụ `backup_route_revisions_2026-11-30.csv`) ở nơi an toàn, **không** commit vào repo:

```sql
select revision_id, subject_id, status, content
from app.revisions
where subject_type = 'ROUTE'
order by subject_id, revision_number;
```

### Bước 2. Kiểm trước (chỉ đọc)

```sql
-- (a) Tuyến sẽ làm migration DỪNG: bản phát hành chỉ có nhãn "Cần đi dễ dàng". Kỳ vọng: 0 dòng.
select r.route_id, v.content #>> '{name,vi}' as ten_tuyen, r.status
from app.revisions v
join app.routes r on r.route_id = v.subject_id
where v.subject_type = 'ROUTE' and v.status = 'PHAT_HANH' and r.status in ('HOAT_DONG', 'TAM_DONG')
  and (v.content -> 'groupTags') ? 'GROUP_CAN_DE_DANG'
  and not exists (select 1 from jsonb_array_elements_text(v.content -> 'groupTags') t where t <> 'GROUP_CAN_DE_DANG');

-- (b) Tổng quan: tuyến nào đang mang nhãn cũ (sẽ bị gỡ), số revision chưa có guideTags (sẽ được gán cả hai)
select count(*) filter (where content -> 'groupTags' ? 'GROUP_CAN_DE_DANG') as se_go_ma_cu,
       count(*) filter (where not content ? 'guideTags') as se_gan_guide
from app.revisions where subject_type = 'ROUTE';
```

Nếu (a) có dòng: cán bộ thêm một nhãn Đối tượng khác cho các tuyến đó, xuất bản lại, rồi chạy lại (a). Nếu quên bước này, migration ở bước 4 sẽ tự dừng, nêu tên tuyến và **không thay đổi gì** (đã kiểm bằng giả lập trên stack local).

### Bước 3. Xem trước (không ghi gì)

```powershell
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

Kỳ vọng: mọi migration trước đó có cả cột Local và Remote; **chỉ** `20261128090000` có Local mà chưa có Remote; dry-run chỉ liệt kê đúng file đó. Khác đi thì dừng lại và báo agent.

### Bước 4. Áp migration

```powershell
npx supabase db push --linked
```

Trả lời `Y` khi được hỏi; nhập mật khẩu database nếu CLI hỏi. Cả file chạy trong một giao dịch: lỗi ở bất kỳ đâu thì database giữ nguyên như trước. Thành công thì CLI in `Finished supabase db push`.

### Bước 5. Kiểm sau (chỉ đọc)

```sql
-- Kỳ vọng: con_ma_cu = 0, chua_co_guide = 0
select count(*) filter (where content -> 'groupTags' ? 'GROUP_CAN_DE_DANG') as con_ma_cu,
       count(*) filter (where not content ? 'guideTags') as chua_co_guide
from app.revisions where subject_type = 'ROUTE';

-- Kỳ vọng: mỗi tuyến có guide_tags = ["GUIDE_CO_HUONG_DAN_VIEN", "GUIDE_TU_THAM_QUAN"], số tuyến như trước
select route_id, status, group_tags, guide_tags from api.published_routes order by route_id;

-- Kỳ vọng: 'O' (trigger của bảng revision đã bật lại)
select string_agg(distinct tgenabled::text, ',') from pg_trigger
where tgrelid = 'app.revisions'::regclass and not tgisinternal;
```

Mở web du khách đang chạy (bản cũ): danh mục vẫn hiện đủ tuyến như trước.

### Bước 6. Merge PR #91 để Vercel deploy frontend

Chuyển PR khỏi trạng thái nháp rồi merge (hoặc báo agent merge). Chờ deploy Production của Vercel ở trạng thái Ready.

### Bước 7. Kiểm trên web thật (non-destructive)

1. Danh mục tuyến: thẻ có thời gian dạng "1h45'", chip "Tự đi được" (icon giày), "Xem chi tiết ›"; không còn chip mức độ và "Cần tải trước".
2. Gợi ý tuyến: bốn nhóm, chọn nhiều ý, "Bỏ chọn tất cả"; nhóm Đối tượng có "Đi theo đoàn"; nhóm Hướng dẫn viên.
3. Trang quản trị, editor tuyến bước 3 "Nhãn gợi ý tuyến": có nhóm Hướng dẫn viên, mỗi tuyến đã tích cả hai ý.
4. Điện thoại đang mở app: bấm "Cập nhật" khi có lời nhắc (đang có chuyến chưa kết thúc thì app hoãn cập nhật tới khi kết thúc chuyến).

### Bước 8. Việc của cán bộ sau deploy (D5, D6)

- Bỏ "Tự tham quan được" ở **Chinh phục Đỉnh Mây Bạc** và **Xuyên rừng Bống – Bản Khanh**, xuất bản lại. Thẻ của hai tuyến sẽ đổi sang "Cần hướng dẫn viên" (icon cờ).
- Xem lại **Khu Cổng vườn** có cần nhãn "Đi theo đoàn" không.
- Rà nhanh nhãn Hướng dẫn viên của các tuyến còn lại (migration gán cả hai ý cho mọi tuyến).

### Nếu có sự cố

| Tình huống | Làm gì |
|---|---|
| Bước 4 dừng với câu "các tuyến sau chỉ có nhãn Cần đi dễ dàng…" | Không có gì thay đổi. Làm như bước 2 (a), rồi chạy lại bước 4 |
| Bước 4 lỗi khác | Không có gì thay đổi (giao dịch). Gửi nguyên văn lỗi cho agent, chưa merge |
| Đã áp migration, chưa merge, thấy bất thường | Web cũ vẫn chạy; chưa merge, báo agent |
| Đã merge, web mới có lỗi | Revert commit merge trên GitHub để Vercel deploy lại bản cũ; database giữ nguyên vì web cũ chạy được với nó. Báo agent |
| Cần trả lại nhãn cũ trong database (hiếm) | Dùng file CSV của bước 1; agent soạn câu khôi phục cột `content` theo `revision_id` |

### Kết quả audit tổng thể (2026-11-30, agent, trên stack local)

- Các hàm và view bị ghi đè đều trích từ bản định nghĩa **mới nhất** (không migration nào sau đó định nghĩa lại); so từng hàm với bản cũ: chỉ khác đúng phần nhãn (`display_name`, `field_label_base`, `revision_content_problems`, `normalize_route_content`, `route_save_issues`, `route_publish_issues`, `route_changes`) và view `api.published_routes` chỉ thêm cột `guide_tags` ở cuối.
- Lịch sử thay đổi cũ lưu sẵn chữ đã dịch nên vẫn hiện "Cần đi dễ dàng", không lộ mã thô.
- Thêm lưới an toàn: bản phát hành chỉ có nhãn cũ thì migration dừng và nêu tên tuyến.
- Giả lập nâng cấp bằng `supabase migration up` trên dữ liệu kiểu cũ: trường hợp phải dừng thì không ghi nhận migration, trigger vẫn bật, dữ liệu giữ nguyên; trường hợp thành công thì gỡ mã cũ, gán `guideTags`, giữ nguyên `concurrency_revision` và `last_edited_at`, view trả `guide_tags`.
- `supabase db reset` (mọi migration từ đầu) sạch; pgTAP 14 file, 671 test đạt; e2e tích hợp trên stack local m01, m02, m03 đạt khi chạy tuần tự (Q18 cần thời gian chờ dài hơn, đã nâng lên 120 giây).
- Frontend cũ trên `main` chọn cột tường minh khi đọc `published_routes` nên không bị cột mới ảnh hưởng.
