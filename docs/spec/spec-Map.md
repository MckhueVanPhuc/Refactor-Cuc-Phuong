# Spec Document: Park Map — Bản đồ VQG Cúc Phương cho màn du khách M01 và M02

| Field | Value |
|---|---|
| Module | Park Map (năng lực bản đồ tham khảo đồng hành trên màn du khách M01 và M02) |
| Version | 1.6 |
| Status | Behavioral baseline — Change Brief [CHG-MAP-2026-12-11-01](../../specs/015-park-map/change-brief-CHG-MAP-2026-12-11-01.md) APPROVED 2026-12-11 (§5.3 điền 2026-12-13; v1.2 2026-12-15; v1.3 2026-12-16: khóa xoay toàn cảnh, gamification điểm đã quét, bỏ khoảng cách ước tính, ghi nhận UI quét tự do, bóng mờ hơn & vị trí giữa mép phải, nhãn pill không đè pin; v1.4 2026-12-17: ảnh điểm dừng lưu trên máy, quét lại chạy lại sóng, ghi nhận điểm ngoài tuyến, nổi bật điểm quét gần nhất; v1.5 2026-12-19: nền bản đồ Hybrid toàn Việt Nam khi online + Cúc Phương offline nâng độ nét, bay tới vị trí thật toàn Việt Nam khi online; v1.6 2026-12-19: popup Mila hỏi bật vị trí lần đầu, bỏ thanh GPS cố định khi bình thường, hướng dẫn bật quyền theo thiết bị) |
| Last updated | 2026-12-19 (v1.6: OD-MAP-26…27) |
| Consumers | Visitor web app: màn du khách M01 và M02 (ẩn ở `/admin/*`, màn chọn ngôn ngữ lần đầu, `INTRO` overlay của Mila, lúc camera quét QR đang mở và lúc có hộp thoại) |
| Depends on | spec-M01 v3.2 và spec-M02 v3.8 (đọc `LanguagePreference`, `PlaySession` `DANG_DIEN_RA`, `CheckpointVisit`) |
| MVP priority | Could (quyết định 2026-12-11; ghi nhận trong `MVP-Scope.md` §3.8) |

Tài liệu này đặc tả năng lực **Bản đồ VQG Cúc Phương (Park Map)**: một nút bong bóng bản đồ kéo thả, tự mờ nhẹ tại chỗ ở mép màn hình trên các màn du khách M01 và M02. Khi mở, bản đồ hiển thị toàn khu vực Vườn Quốc gia Cúc Phương cùng 17 điểm dừng cấu hình tĩnh (kèm thanh lướt ngang chọn nhanh điểm dừng, marker ảnh đại diện và bottom sheet mô tả song ngữ tĩnh lấy ảnh từ các mã QR), chạy **100% offline** sau lần mở app đầu tiên, đồng bộ trạng thái đã quét QR từ phiên M02 đang chạy, và cho phép du khách chủ động bật định vị GPS cục bộ trên thiết bị. Bản đồ chỉ mang tính tham khảo; nó không thay đổi luật, contract, entity, trạng thái hay quyền của `spec-M01`, `spec-M02` hoặc `spec-M03`, không lưu hay gửi tọa độ du khách ra khỏi thiết bị, và QR vẫn là cơ chế check-in duy nhất.

Các quyết định nghiệp vụ do chủ dự án chốt được ghi tại §7.

## 1. Purpose and scope

Du khách đi rừng Cúc Phương cần một bản đồ trực quan để định hướng tổng thể vị trí các điểm dừng trong Vườn, biết mình đang ở đâu (nếu bật GPS) và nhìn thấy các điểm đã quét QR ngay cả khi vào sâu trong rừng mất hoàn toàn sóng di động.

Trong phạm vi:

- Một nút tròn (bong bóng bản đồ, dùng icon bản đồ do chủ dự án cung cấp) nổi trên màn du khách M01/M02, kéo thả theo mép, tự mờ nhẹ tại chỗ sau 3 giây (không núp nửa ra khỏi mép màn hình), và hiển thị chấm báo nhỏ khi có điểm dừng mới được quét lần đầu trong phiên.
- Màn bản đồ toàn màn hình phủ lên màn đang xem, đóng bằng nút Đóng hoặc nút Back của thiết bị mà vẫn giữ nguyên trạng thái màn cũ; có thanh trạng thái GPS nổi và thanh cuộn ngang liệt kê các điểm dừng để chạm là phóng tới đúng điểm dừng đó.
- Bản đồ nền vector **Hybrid 2 tầng** (`OD-MAP-24`): khi có mạng nạp nền vector toàn Việt Nam (OpenFreeMap `liberty`) để xem chi tiết phố xá và vị trí hiện tại trên cả nước; khi mất mạng hoặc máy chủ bản đồ ngoài chậm/lỗi tự động chuyển sang gói bản đồ vector vùng VQG Cúc Phương (`cuc-phuong.pmtiles`, nâng độ tương phản và bật lớp `landcover`/`pois`) đóng gói sẵn trong precache để chạy **100% offline**, 0 request ngoài lúc mất mạng.
- Hiển thị cố định toàn bộ điểm dừng của các tuyến đang hoạt động (17 điểm, §5.3) từ danh sách tĩnh ở frontend dạng marker pin ảnh đại diện (cùng khung pin với icon ảnh khi điểm chưa có ảnh); khớp trạng thái đã quét theo **mã điểm dừng `checkpointId`** của M03 trong phiên M02 hiện tại; mở bottom sheet chi tiết hiển thị thư viện ảnh từ QR gắn tĩnh và mô tả/thông tin nhanh song ngữ VI/EN cấu hình tĩnh (làm mẫu trước 3 điểm dừng, mở rộng dần cho các điểm còn lại mà không sửa DB/M03).
- Chấm báo, hiệu ứng sáng và sóng lan 2–3 nhịp ở lần quét đầu tiên của mỗi điểm dừng; quét lại điểm đã ghi nhận chỉ chạy lại sóng, không chấm báo (`OD-MAP-21`).
- Định vị GPS cục bộ theo yêu cầu (mặc định tắt), chỉ chạy khi bản đồ đang mở, thông báo ngắn nếu vị trí nằm ngoài vùng VQG Cúc Phương, không lưu trữ và không gửi đi đâu.

Ngoài phạm vi:

- Mọi thay đổi đối với luật, contract, entity, database, `JourneySnapshot` hay giao diện quản trị `spec-M03`.
- Hiển thị trạng thái tạm đóng (`TEMPORARILY_CLOSED`) của điểm dừng trên bản đồ (bản đồ tĩnh không đọc dữ liệu live từ M03; thông báo tạm đóng vẫn hiển thị khi quét QR theo `spec-M02` §3 US-M02-08).
- Vẽ đường đi theo tuyến, chỉ đường từng bước (turn-by-turn navigation), cảnh báo khi đến gần điểm (geofence), hoặc tự động check-in bằng GPS.
- Lưu lịch sử vị trí GPS hoặc gửi tọa độ lên máy chủ / analytics / công cụ theo dõi lỗi.
- Mở thẳng màn thuyết minh live của từng mã QR M02 từ thẻ điểm trên bản đồ (mô tả trên bottom sheet là phần giới thiệu tĩnh song ngữ của điểm dừng phục vụ tham khảo, không thay thế màn đọc nội dung sau khi quét QR).
- Nút thu phóng `+/-` (du khách dùng thao tác tay hai ngón, chạm hai lần hoặc nút Toàn cảnh).
- Mila xuất hiện thường trực trên bản đồ (Mila chỉ xuất hiện trong hộp thoại mềm hỏi bật vị trí lần đầu mở bản đồ — `OD-MAP-26`).

## 2. Actors

| Actor | Type | Responsibilities |
|---|---|---|
| Du khách (có phiên) | Primary | Kéo/mở bong bóng bản đồ, xem các điểm dừng và trạng thái đã quét QR của phiên đang chạy, bật/tắt GPS tùy chọn. |
| Du khách tự do / chưa chọn tuyến | Primary | Xem bản đồ VQG Cúc Phương, vị trí các điểm dừng và GPS; điểm đã quét tự do vẫn sáng (`OD-MAP-18`). |
| Hệ thống bản đồ | System | Quản lý bong bóng, tải nền bản đồ offline từ bộ nhớ app, đọc lượt ghé M02 (read-only), khớp mã điểm dừng và hiển thị GPS cục bộ. |
| M01, M02 | Internal modules | Cung cấp `LanguagePreference`, `PlaySession` (`DANG_DIEN_RA`), `CheckpointVisit` và phát tín hiệu ẩn khi mở màn chọn ngôn ngữ, hộp thoại, camera quét QR hoặc overlay giới thiệu Mila. |

## 3. User scenarios and acceptance criteria

### US-MAP-01 — Bong bóng bản đồ kéo thả và tự mờ nhẹ tại chỗ

1. Bong bóng bản đồ hiển thị dưới dạng nút tròn dùng icon bản đồ do chủ dự án cung cấp (`assets/icons/map-bubble-icon.png`) trên các màn du khách M01/M02; vị trí xuất hiện lần đầu ở **mép phải, chính giữa theo chiều dọc** (`yRatio = 0.5`, `OD-MAP-19`).
2. Du khách có thể kéo thả bong bóng bằng một ngón tay trong vùng an toàn giữa thanh app trên và thanh tab dưới; khi thả tay, bong bóng tự hút vào mép trái hoặc phải gần nhất và lưu vị trí trên trình duyệt.
3. Không có thao tác kéo để tắt hẳn bong bóng.
4. Sau 3 giây không tương tác, bong bóng **đứng nguyên vị trí ở mép và mờ mạnh tại chỗ** (`opacity` giảm sâu để tránh cản trở tầm nhìn, không trượt núp nửa ra khỏi mép màn hình — `OD-MAP-12`, `OD-MAP-19`).
5. Khi đang ở trạng thái mờ tại chỗ:
   - Kéo (`> 8 px`) làm bong bóng sáng rõ hoàn toàn và di chuyển theo tay ngay.
   - Chạm (`≤ 8 px`): làm bong bóng sáng rõ và mở thẳng màn bản đồ (`OD-MAP-12`).
6. Bong bóng tự động ẩn ở: `/admin/*`, màn chọn ngôn ngữ lần đầu (`LanguageGate`), màn giới thiệu Mila lần đầu (`INTRO` overlay), lúc camera quét QR đang mở (`/scan` hoặc scanner trên `/trip`), và lúc đang có hộp thoại mở.
7. Bong bóng có nhãn truy cập ("Mở bản đồ" / "Open map") và mở được bằng bàn phím.

### US-MAP-02 — Màn bản đồ VQG Cúc Phương

1. Chạm mở bản đồ sẽ hiển thị bản đồ toàn màn hình phủ lên màn hiện tại.
2. Bấm nút Đóng hoặc nút Back của điện thoại/trình duyệt sẽ đóng bản đồ và quay lại đúng màn cũ, giữ nguyên trạng thái trước đó.
3. Khung nhìn mặc định khi mở là toàn cảnh VQG Cúc Phương với 15 điểm dừng. Ở chế độ **online** (`OD-MAP-24`), `maxBounds` mở rộng toàn Việt Nam (`maxZoom` 18,5) và cho phép xoay tự do để du khách xem cả đường tới Vườn và vị trí hiện tại ngoài Vườn; ở chế độ **offline**, `maxBounds` kẹp gọn trong vùng tile Cúc Phương có dữ liệu để **không thừa khoảng trắng ở các mép màn hình điện thoại**, vẽ rõ đường viền Vườn, địa hình phủ xanh (`landcover`), địa điểm (`pois`), đường mòn và địa danh dễ đọc (`OD-MAP-13`, `OD-MAP-24`).
4. Hỗ trợ kéo 1 ngón, phóng to/thu nhỏ 2 ngón và chạm hai lần để phóng to; không hiển thị nút `+/-`. Ở chế độ **offline**, **khóa xoay bản đồ ở Toàn cảnh** để không lộ vùng trống ngoài rìa tile và chỉ cho phép xoay trong giới hạn an toàn (`±45°`) khi đang phóng/focus vào 1 điểm (`zoom ≥ 13.5` hoặc đang chọn điểm — `OD-MAP-16`); ở chế độ **online**, cho phép xoay tự do.
5. Phía trên bản đồ là **thanh cuộn ngang chọn nhanh điểm dừng** (gồm nút Toàn cảnh + danh sách các điểm dừng có tọa độ; chạm vào một điểm dừng sẽ phóng bản đồ tới điểm đó và mở thẻ chi tiết — `OD-MAP-14`); thẻ thông báo GPS gọn chỉ xuất hiện tạm thời khi đang định vị, khi có lỗi (kèm nút Thử lại / Cách bật / Đóng) hoặc khi ở chế độ offline ngoài Vườn (`OD-MAP-27`). Góc phải dưới có 3 nút điều khiển: **La bàn** (chỉ hiện khi bản đồ đã xoay khỏi hướng Bắc; chạm để quay về hướng Bắc), **Vị trí của tôi** (đổi trạng thái trực quan theo tắt / đang tìm / đang bật / lỗi), và **Toàn cảnh** (thu về khung toàn VQG Cúc Phương).
6. Nhãn điểm, thanh chọn nhanh, bottom sheet chi tiết và giao diện bản đồ hiển thị theo `LanguagePreference` hiện hành (hoặc quy tắc ngôn ngữ thiết bị của `spec-M02` BR-M02-024 khi mở từ link QR chưa có preference).
7. Hiển thị dòng ghi nguồn dữ liệu cỡ nhỏ ở góc màn hình: `"© OpenFreeMap · © OpenStreetMap"` ở chế độ online và `"© OpenStreetMap"` ở chế độ offline.

### US-MAP-03 — Điểm dừng tĩnh, thẻ chi tiết song ngữ & đồng bộ lượt quét QR một lần

1. Bản đồ luôn hiển thị cố định toàn bộ điểm dừng có tọa độ trong danh sách tĩnh §5.3 dưới dạng **marker pin ảnh đại diện** neo đúng mũi nhọn xuống tọa độ (`anchor: 'bottom'`; lúc đang tải ảnh hiện cùng khung pin với nền chờ, điểm không có ảnh hiện cùng khung pin với icon ảnh, không dùng chấm tròn icon lá — `OD-MAP-20`) kèm nhãn tên nằm tách hẳn bên dưới mũi nhọn (thẻ pill nổi bật khi phóng gần/chọn điểm, tránh đè lên pin — `OD-MAP-15`, `OD-MAP-19`).
2. Khi có phiên `DANG_DIEN_RA`, bản đồ đọc danh sách lượt ghé `CheckpointVisit` (read-only) và khớp với danh sách tĩnh theo **mã điểm dừng `checkpointId`** (mã ổn định của thư viện điểm dừng M03, không đổi khi quản trị viên đổi tên điểm dừng). Khi du khách **quét tự do không theo tuyến**, Park Map ghi nhận cục bộ `checkpointId` vào kho UI riêng của bản đồ (`localStorage`, hoàn toàn tách khỏi 3 store M02 và không đồng bộ về M03) để vẫn sáng điểm & kích hoạt hiệu ứng trên bản đồ (`OD-MAP-18`); các điểm này sáng sẵn khi du khách bắt đầu một chuyến sau đó, không bật chấm báo cho tới khi được quét trong chuyến. Khi du khách **đang có chuyến và quét điểm ngoài tuyến**, Park Map ghi nhận cục bộ theo phiên đó và cho điểm sáng, chấm báo, sóng như điểm thuộc tuyến; hành trình, lượt ghé và bản ghi gửi M03 không đổi (`BR-M02-008`, `OD-MAP-22`). Khi mất mạng, điểm của mã ngoài tuyến được nhận ra bằng bảng mã QR công khai đã lưu trên máy; chưa có bảng thì không ghi nhận.
3. Điểm dừng đã có lượt ghé được hiển thị nổi bật kiểu **gamification** (huy hiệu viền vàng–xanh, dấu tích/ngôi sao, hào quang và huy hiệu đếm tiến độ khám phá `X/15` — `OD-MAP-17`). Riêng **điểm quét gần nhất** có màu cam đỏ, quầng nhịp chậm và chú thích `"Vừa quét"` trên pin, huy hiệu `"Điểm bạn quét gần nhất"` trên bottom sheet; giữ nguyên khi mở lại web cho tới khi quét điểm khác hoặc điểm không còn sáng (`OD-MAP-23`).
4. **Hiệu ứng điểm mới và quét lại:** Khi một điểm dừng lần đầu tiên được ghi nhận lượt ghé (tức là ở mã QR bất kỳ đầu tiên của điểm dừng đó):
   - Bong bóng bản đồ hiện 1 chấm báo nhỏ (biến mất khi du khách mở bản đồ).
   - Khi mở bản đồ, điểm dừng mới chạy hiệu ứng mở khóa gamification (marker nảy nhẹ + sóng kép + tia sáng bung tỏa 1 lần rồi dừng). Nếu du khách quét liên tiếp nhiều điểm dừng mới trước khi mở bản đồ, toàn bộ các điểm mới chưa xem đều chạy hiệu ứng 1 lần cùng lúc rồi được đánh dấu đã xem.
   - Quét thêm mã QR khác cùng điểm dừng đó (hoặc quét lại mã cũ) **không** bật lại chấm báo, nhưng lần mở bản đồ kế tiếp **chạy lại sóng một lần** tại điểm đó (`OD-MAP-21`). Mở bản đồ mà không có lần quét nào mới thì không chạy hiệu ứng.
5. Nếu công tắc "Hiệu ứng chuyển động" tắt hoặc thiết bị bật giảm chuyển động, chấm chỉ đổi màu/huy hiệu, không chạy hiệu ứng sóng/bung tia.
6. Chạm vào một điểm dừng trên bản đồ (hoặc chọn trên thanh cuộn ngang ở đầu màn hình) sẽ phóng tới điểm đó (căn marker lên nửa trên để không bị che) và mở **bottom sheet chi tiết** ở đáy màn hình (đóng bằng thao tác **vuốt xuống** giống Google Maps, chạm nền bản đồ hoặc phím `Esc`, không dùng nút dấu `×`):
   - Luôn hiển thị: tên điểm dừng (VI/EN) và huy hiệu `"Đã quét QR"` khi điểm đã quét (ẩn khi chưa quét, không ghi `"đã đến"`, **không hiển thị dòng khoảng cách ước tính `"Approx. ... away"`** — `OD-MAP-17`).
   - Toàn bộ 15 điểm dừng có tọa độ có dữ liệu tĩnh song ngữ VI/EN (`OD-MAP-15`): hiển thị nhãn phân loại, giờ mở cửa, 1 hàng chip hoạt động nổi bật, thư viện ảnh lướt ngang kèm bộ đếm `1/N` (lấy tự động từ ảnh các QR của điểm dừng qua nguồn công khai khi online; khi offline dùng ảnh tĩnh gắn sẵn hoặc ảnh đại diện đã lưu trên máy — `OD-MAP-20`), đoạn mô tả giới thiệu song ngữ VI/EN, và lưới thông tin nhanh 2×2 (Thời điểm đẹp nhất, Độ khó, Vé/Ghi chú, Tiện ích — trường nào không có thì ẩn sạch, không hiện placeholder).
   - Không có nút mở màn thuyết minh live M02 của từng mã QR.
7. Khi phiên kết thúc hoặc tự đóng sau 24 giờ (`BR-M02-022`), điểm của phiên cũ, gồm cả điểm ngoài tuyến quét trong phiên, trở về trạng thái thường (trừ các điểm khách quét tự do được lưu riêng ở kho UI cục bộ của bản đồ).
8. Nếu thiết bị không hỗ trợ WebGL hoặc không nạp được dữ liệu bản đồ, overlay hiển thị thông báo lỗi ngắn song ngữ (`MSG-MAP-014`) kèm nút Đóng; các màn M01/M02 vẫn hoạt động bình thường.

### US-MAP-04 — Định vị GPS cục bộ

1. Khi du khách mở bản đồ **lần đầu tiên** (áp dụng cho cả quét trong app và quét tự do `/q/...`) mà trình duyệt chưa cấp sẵn quyền vị trí (`permission !== 'granted'`), hệ thống hiện một **hộp thoại mềm có Mila** (`OD-MAP-26`, lưu cờ UI đã hỏi `cpq.map.gpsPromptSeen.v1` vào `localStorage`, không lưu tọa độ) hỏi xác nhận bật vị trí với 2 nút **"Bật vị trí"** và **"Để sau"**. Nếu công tắc mascot tắt, hộp thoại giữ nội dung chữ sạch không kèm ảnh Mila. Nếu trình duyệt đã ở trạng thái `granted`, bản đồ tự bật định vị mà không hỏi lại.
2. Hệ thống chỉ gọi `navigator.geolocation` khi du khách bấm **"Bật vị trí"** trên hộp thoại Mila (chạy đồng bộ trong thao tác chạm để hợp lệ trên iOS Safari), bấm nút **Vị trí của tôi**, bấm **Thử lại**, hoặc khi trình duyệt đã cấp sẵn quyền `granted`. Khi ở trạng thái tắt hoặc đang hiện chấm xanh bình thường, **không hiển thị thanh thông báo GPS cố định** (`OD-MAP-27`).
3. Khi đã cấp quyền: hiển thị chấm xanh vị trí hiện tại kèm vòng bán kính sai số và cập nhật khi di chuyển (hoạt động cả khi mất sóng di động); nếu chế độ độ chính xác cao bị hết giờ trong nhà, tự thử dự phòng độ chính xác tiêu chuẩn trước khi báo lỗi.
4. Ở chế độ **online** (`OD-MAP-25`), khi bấm **Vị trí của tôi** (hoặc ngay lần định vị đầu sau khi bấm), bản đồ **bay thẳng tới vị trí hiện tại trên bản đồ Việt Nam** kể cả khi du khách đang ở ngoài VQG Cúc Phương (ví dụ Hà Nội); bấm **Toàn cảnh** đưa ngay về khung VQG Cúc Phương. Ở chế độ **offline**, nếu vị trí GPS nằm ngoài khung vùng VQG Cúc Phương thì bản đồ giữ nguyên khung Vườn và hiện thẻ thông báo gọn có nút đóng *"Bạn đang ở ngoài khu vực phạm vi"* / *"You are outside the park area"*.
5. Nếu bị từ chối quyền, hết thời gian chờ hoặc không lấy được tín hiệu, hiện thẻ thông báo gọn kèm nút **Thử lại**, nút **Cách bật** (mở hướng dẫn đúng thiết bị: iPhone Safari, In-App Browser Zalo/Messenger, Android Chrome hoặc trình duyệt khác — `OD-MAP-27`) và nút đóng; bản đồ vẫn sử dụng bình thường.
6. Chỉ theo dõi vị trí khi bản đồ đang mở và trang đang hiển thị; đóng bản đồ hoặc ẩn trang phải dừng theo dõi ngay để tiết kiệm pin.
7. Tọa độ GPS không được lưu vào IndexedDB, `localStorage`, log hay gửi về máy chủ/analytics.

### US-MAP-05 — Hoạt động 100% offline & không ảnh hưởng tải trang đầu

1. Dữ liệu vector bản đồ vùng Cúc Phương, bộ chữ tiếng Việt (glyphs), icon và mã thư viện bản đồ được tải sẵn vào bộ nhớ trình duyệt (precache) ở lần mở app đầu tiên cho mọi du khách.
2. Khi có mạng, bản đồ nạp nền vector toàn Việt Nam (OpenFreeMap `liberty`) với cơ chế hết giờ an toàn; khi mất mạng hoàn toàn trong rừng (hoặc nguồn ngoài không khả dụng), bản đồ tự động dùng gói offline `cuc-phuong.pmtiles` với **0 request ra domain bản đồ ngoài** trong lúc offline — nền bản đồ Vườn, điểm dừng, trạng thái đã quét và GPS vẫn hoạt động bình thường (`OD-MAP-24`).
3. Thư viện bản đồ chỉ nạp lazy khi du khách mở bản đồ lần đầu, không làm chậm trang đầu và không làm giảm chỉ số Lighthouse / CLS hiện có.

## 4. Flow

```mermaid
sequenceDiagram
    actor Visitor as Du khách
    participant M02 as M02 IndexedDB
    participant Bubble as Bong bóng bản đồ
    participant Overlay as Màn bản đồ (Lazy)
    participant GPS as Geolocation API

    Note over Visitor,M02: Sau khi quét QR bất kỳ đầu tiên của Checkpoint A
    M02-->>Bubble: CheckpointVisit mới (Checkpoint A)
    Bubble->>Bubble: So checkpointId -> chưa xem -> hiện chấm báo nhỏ

    Visitor->>Bubble: Chạm lần 1 (nếu đang lấp ló)
    Bubble->>Bubble: Hiện đầy đủ + reset timer 3s
    Visitor->>Bubble: Chạm lần 2
    Bubble->>Overlay: Mở bản đồ (lazy load chunk + đọc PMTiles từ precache)
    Overlay->>Overlay: Xóa chấm báo + chạy sóng 2-3 nhịp tại Checkpoint A (1 lần)

    opt Du khách chủ động bật GPS
        Visitor->>Overlay: Bấm "Bật vị trí" / "Vị trí của tôi"
        Overlay->>GPS: watchPosition()
        alt Trong khung VQG Cúc Phương
            GPS-->>Overlay: (lat, lng, accuracy) -> vẽ chấm xanh cục bộ
        else Ngoài khung VQG Cúc Phương
            GPS-->>Overlay: (lat, lng) -> giữ khung Vườn + báo ngoài khu vực
        end
    end

    Visitor->>Overlay: Bấm Đóng hoặc nút Back
    Overlay->>GPS: clearWatch()
    Overlay-->>Visitor: Đóng bản đồ, giữ nguyên màn trước đó
```

## 5. Functional requirements & Business rules

### 5.1 Functional Requirements

| ID | Requirement | Baseline |
|---|---|---|
| FR-MAP-001 | Hiển thị bong bóng bản đồ nổi trên các màn du khách M01/M02 và tự ẩn theo ngữ cảnh (`R-01`, `R-07`). | Required |
| FR-MAP-002 | Hỗ trợ kéo thả 1 ngón, tự hút vào mép trái/phải gần nhất trong vùng giữa thanh app và thanh tab dưới, lưu vị trí UI trên trình duyệt (`R-02`, `R-05`, `R-06`). | Required |
| FR-MAP-003 | Mờ nhẹ tại chỗ sau 3 giây không thao tác (không núp nửa ra mép); phân biệt chạm và kéo (~8 px); sáng rõ lại khi tương tác (`OD-MAP-12`). | Required |
| FR-MAP-004 | Hỗ trợ truy cập bàn phím và nhãn đọc cho bong bóng và toàn bộ điều khiển bản đồ (`R-08`). | Required |
| FR-MAP-005 | Mở bản đồ toàn màn hình giữ trạng thái màn cũ; đóng bằng nút Đóng hoặc Back trình duyệt (`R-10`). | Required |
| FR-MAP-006 | Hiển thị bản đồ nền Hybrid (`OD-MAP-24`): online toàn Việt Nam (OpenFreeMap `liberty`, `maxBounds` Việt Nam, `maxZoom` 18,5, xoay tự do) và offline vùng VQG Cúc Phương cắt gọn không thừa khoảng trắng (`maxBounds` Vườn, nâng độ nét & lớp `landcover`/`pois`, khóa xoay ở Toàn cảnh), cử chỉ tay (kéo, zoom 2 ngón, chạm 2 lần, xoay 2 ngón), không có nút `+/-`, có thanh cuộn ngang chọn nhanh điểm dừng, thẻ thông báo GPS gọn chỉ hiện khi cần (`OD-MAP-27`) và 3 nút La bàn / Vị trí của tôi / Toàn cảnh (`OD-MAP-13`, `OD-MAP-14`, `OD-MAP-24`). | Required |
| FR-MAP-007 | Hiển thị nhãn điểm, thanh chọn nhanh, bottom sheet chi tiết và copy bản đồ theo ngôn ngữ VI/EN hiện hành; hiển thị ghi nguồn `"© OpenFreeMap · © OpenStreetMap"` khi online và `"© OpenStreetMap"` khi offline (`R-14`, `R-15`, `OD-MAP-24`). | Required |
| FR-MAP-008 | Hiển thị các điểm dừng tĩnh §5.3 dạng marker pin ảnh đại diện (cùng khung pin khi đang tải hoặc chưa có ảnh; không số thứ tự — `OD-MAP-20`) và mở bottom sheet chi tiết song ngữ VI/EN (trạng thái quét, khoảng cách GPS, carousel ảnh QR gắn tĩnh, mô tả và thông tin nhanh tĩnh — `OD-MAP-15`). | Required |
| FR-MAP-009 | Đọc lượt ghé phiên M02 đang chạy (read-only), khớp theo `checkpointId`; đổi trạng thái sáng cho điểm đã quét, gồm điểm quét tự do và điểm ngoài tuyến ghi nhận cục bộ (`R-22`, `R-26`…`R-28`, `OD-MAP-18`, `OD-MAP-22`). | Required |
| FR-MAP-010 | Kích hoạt chấm báo trên bong bóng và hiệu ứng sóng 2–3 nhịp ở lần quét đầu tiên của mỗi điểm dừng; quét lại chỉ chạy lại sóng (`OD-MAP-21`); tôn trọng giảm chuyển động (`R-23`, `R-24`). | Required |
| FR-MAP-011 | Quản lý GPS cục bộ: hộp thoại mềm Mila hỏi 1 lần khi mở bản đồ lần đầu cho cả quét trong app & quét tự do (`OD-MAP-26`), ẩn thanh GPS khi tắt/bật bình thường, tự bật nếu đã `granted`, dự phòng trong nhà khi timeout, vẽ chấm xanh + vòng sai số, bay tới vị trí hiện tại toàn Việt Nam khi online (`OD-MAP-25`), dừng khi đóng/ẩn trang, thông báo lỗi kèm nút Thử lại & hướng dẫn bật quyền theo thiết bị (`OD-MAP-27`). | Required |
| FR-MAP-012 | Bảo đảm không lưu trữ, không ghi log và không gửi tọa độ GPS ra khỏi thiết bị (`R-35`). | Required |
| FR-MAP-013 | Đóng gói bản đồ nền PMTiles, glyphs tiếng Việt và engine để chạy 100% offline ở lần mở đầu cho mọi khách và nạp lazy lúc mở bản đồ; hỗ trợ Hybrid online toàn Việt Nam với tự động fallback sang gói offline khi mất mạng hoặc nguồn ngoài lỗi (`R-40`…`R-42`, `OD-MAP-24`). | Required |

### 5.2 Business Rules

- **BR-MAP-01 (Read-only M02):** Bản đồ chỉ đọc `PlaySession` (`DANG_DIEN_RA`) và `CheckpointVisit`, tuyệt đối không ghi dữ liệu nghiệp vụ vào IndexedDB hay gửi về server.
- **BR-MAP-02 (Không check-in GPS):** QR vẫn là cơ chế check-in duy nhất; vị trí GPS chỉ để tham khảo trên màn hình.
- **BR-MAP-03 (Khớp theo mã điểm dừng):** So khớp chính xác `CheckpointVisit.checkpointId` với `checkpointId` của danh sách tĩnh §5.3. Đổi tên điểm dừng ở M03 không làm mất khớp. Lượt ghé có `checkpointId` không nằm trong danh sách tĩnh thì không hiển thị trên bản đồ; bản build không phải Production ghi cảnh báo để phát hiện danh sách tĩnh thiếu điểm.
- **BR-MAP-04 (Sóng 1 lần theo checkpoint):** Tập `seen` lưu theo `(sessionId, checkpointKey)` cục bộ; chấm báo chỉ bật cho lần đầu điểm dừng đó được quét trong phạm vi (phiên, hoặc quét tự do). Mỗi lần quét được ghi nhận cho tối đa 1 lần sóng ở lần mở bản đồ kế tiếp (`OD-MAP-21`).
- **BR-MAP-05 (Không dịch bố cục):** Bong bóng dùng `position: fixed`, không chèn vào dòng chảy layout để giữ CLS = 0.

### 5.3 Danh sách điểm dừng tĩnh

Danh sách 17 điểm dừng thuộc 7 tuyến đang hoạt động (chủ dự án cung cấp mã và tên, 2026-12-13). `checkpointId` là khóa khớp lượt ghé (BR-MAP-03); tên VI/EN dùng làm nhãn trên bản đồ. Tọa độ WGS84; nguồn OSM là snapshot Overpass 2026-12-12 do chủ dự án xác nhận 2026-12-13. Điểm chưa có tọa độ vẫn thuộc danh sách nhưng không vẽ trên bản đồ cho tới khi có tọa độ (OD-MAP-11).

| # | `checkpointId` | Tên tiếng Việt | Tên tiếng Anh | lat | lng | Nguồn tọa độ |
|---|---|---|---|---|---|---|
| 1 | `e2a5e66b-86d5-4279-b3f5-5d86b68675e5` | Bản Khanh (bản Mường) | Khanh Village (Muong ethnic village) | 20.38673 | 105.51960 | OSM node 4106963089 (homestay trong bản) |
| 2 | `cd7d93a0-13fa-49f4-98af-8429a5035860` | Bảo tàng Cúc Phương | Cuc Phuong Museum | 20.24272 | 105.71715 | Chủ dự án cung cấp |
| 3 | `76239a4b-bd7d-4669-8c40-636b7a638a84` | Cây Chò ngàn năm | Thousand-Year-Old Cho Tree | 20.36021 | 105.59870 | OSM node 1995508761 |
| 4 | `ae9196c7-003e-4d88-8ab2-cad36809c2d1` | Cây Sấu cổ thụ | Ancient Sau Tree | 20.34929 | 105.59141 | OSM node 10768945036 |
| 5 | `0fd52f1d-a3af-4523-a82a-f539ba3101b6` | Chương trình Bảo tồn Thú ăn thịt và Tê tê | Carnivore and Pangolin Conservation Program | 20.24510 | 105.71600 | Chủ dự án cung cấp |
| 6 | `59f3eb65-780e-4b98-badb-79be181010f6` | Dấu tích cây chò cổ thụ | Remnants of the ancient cho tree | `[NEEDS CLARIFICATION: tọa độ — chủ dự án chưa có, tạm không hiển thị (OD-MAP-11)]` | — | — |
| 7 | `1fa78d40-12af-4d3b-b828-d458a68e4e53` | Đỉnh Mây Bạc | May Bac Peak | 20.35744 | 105.60444 | OSM node 5294733035 |
| 8 | `9e7d1a73-50a9-4fc9-9125-880c7700a29c` | Động Người Xưa | Prehistoric Man Cave | 20.29362 | 105.66837 | OSM node 1725481657 (cửa hang) |
| 9 | `9730cf4a-66e3-461c-b42d-832e640b3ea5` | Động Sơn Cung | Son Cung Cave | 20.35856 | 105.60179 | OSM node 1995508763 (cửa hang) |
| 10 | `b0519e7e-a67d-4761-bc25-7f33f588d2f6` | Khu hồ Mạc | Mac Lake Area | 20.25769 | 105.70825 | OSM way 201095352 (tâm mặt hồ) |
| 11 | `c6927bf4-9d1e-4de3-9317-19c91d6a7cd6` | Rừng nguyên sinh cây Đăng | Dang Tree Primary Forest | 20.31678 | 105.64055 | OSM node 5250159922 (Cây Đăng Cổ Thụ) |
| 12 | `cd2dae13-c95c-491a-8a14-64542f0cbb9e` | Trung tâm Bảo tồn Rùa | Turtle Conservation Program | 20.24709 | 105.71595 | OSM node 14241374101 |
| 13 | `6f7d9bf1-6e4f-470e-b252-888a9eac7988` | Trung tâm Bống | Bong Forest Center | 20.34830 | 105.59779 | OSM node 14241560201 (quầy hướng dẫn) |
| 14 | `30c8454b-7365-4425-bbfc-c18d6c1fcbd8` | Trung tâm Cứu hộ Linh trưởng nguy cấp | Endangered Primate Rescue Center | 20.24608 | 105.71550 | OSM node 14241344222 |
| 15 | `ff11b1a1-438f-4d37-9f80-4ced49f3ac08` | Trung tâm du khách | Visitor Center | 20.25001 | 105.71515 | OSM node 1725481680 (Văn phòng VQG) |
| 16 | `b5fb125f-1ab9-4905-925e-c99572257612` | Vách đá hóa thạch | Fossil Cliff | `[NEEDS CLARIFICATION: tọa độ — chủ dự án chưa có, tạm không hiển thị (OD-MAP-11)]` | — | — |
| 17 | `813d1776-00d6-4fb6-9b68-cff07fa98ccb` | Vườn thực vật | Botanical Garden | 20.34838 | 105.59805 | OSM node 14241975701 (bảng thông tin) |

### 5.4 Message Catalog song ngữ (VI / EN)

| ID | Ngữ cảnh | Tiếng Việt (`vi`) | Tiếng Anh (`en`) |
|---|---|---|---|
| MSG-MAP-001 | Nhãn truy cập nút bong bóng | Mở bản đồ | Open map |
| MSG-MAP-002 | Tiêu đề màn bản đồ | Bản đồ VQG Cúc Phương | Cuc Phuong Park Map |
| MSG-MAP-003 | Nút đóng bản đồ | Đóng bản đồ | Close map |
| MSG-MAP-004 | Nút La bàn / Vị trí / Toàn cảnh | Quay về hướng Bắc / Vị trí của tôi / Toàn cảnh | Reset north / My location / Overview |
| MSG-MAP-005 | Thẻ GPS khi tắt | Vị trí đang tắt · Bật vị trí | Location is off · Turn on location |
| MSG-MAP-006 | Thẻ GPS đang định vị | Đang xác định vị trí… | Locating… |
| MSG-MAP-007 | Thẻ GPS khi đã bật | Đang hiện vị trí của bạn | Showing your location |
| MSG-MAP-008 | GPS ngoài khung Vườn | Bạn đang ở ngoài khu vực phạm vi | You are outside the park area |
| MSG-MAP-009 | Lỗi từ chối quyền GPS | Trình duyệt chưa được cấp quyền vị trí | Location permission was denied |
| MSG-MAP-010 | Lỗi không lấy được tín hiệu / timeout | Không lấy được vị trí lúc này | Unable to get your location right now |
| MSG-MAP-011 | Trạng thái điểm đã quét | Đã quét QR | QR scanned |
| MSG-MAP-012 | Trạng thái điểm chưa quét | Chưa quét | Not scanned yet |
| MSG-MAP-013 | Khoảng cách chim bay ước tính | Cách ước tính {distance} | Approx. {distance} away |
| MSG-MAP-014 | Lỗi WebGL / không mở được bản đồ | Thiết bị không hiển thị được bản đồ lúc này | Map cannot be displayed on this device right now |
| MSG-MAP-015 | Nhãn chip Toàn cảnh & 4 mục thông tin nhanh trên bottom sheet | Tất cả · Thời điểm đẹp nhất / Độ khó / Vé / Tiện ích | All · Best Time / Difficulty / Ticket / Facilities |
| MSG-MAP-016 | Chú thích trên pin của điểm quét gần nhất | Vừa quét | Last scan |
| MSG-MAP-017 | Huy hiệu trên bottom sheet và nhãn đọc của điểm quét gần nhất | Điểm bạn quét gần nhất | Your latest scan |
| MSG-MAP-018 | Tiêu đề hộp thoại Mila hỏi bật vị trí lần đầu (`OD-MAP-26`) | Bật vị trí để xem bạn đang ở đâu nhé? | Turn on location to see where you are? |
| MSG-MAP-019 | Nội dung hộp thoại Mila hỏi bật vị trí lần đầu (`OD-MAP-26`) | Mila sẽ hiện chấm xanh ngay trên bản đồ giúp bạn dễ định hướng. Vị trí chỉ hiện trên máy bạn, không lưu lại và không gửi đi đâu. | Mila will show a blue dot on the map to help you orient yourself. Your location stays on your device and is never stored or sent anywhere. |
| MSG-MAP-020 | Nút phụ trên hộp thoại Mila (`OD-MAP-26`) | Để sau | Not now |
| MSG-MAP-021 | Nút thử lại / xem hướng dẫn bật quyền GPS (`OD-MAP-27`) | Thử lại · Cách bật | Retry · How to enable |
| MSG-MAP-022 | Nút đóng thẻ thông báo GPS gọn (`OD-MAP-27`) | Đóng thông báo vị trí | Dismiss location notice |
| MSG-MAP-023 | Hướng dẫn bật quyền trên iPhone Safari (`OD-MAP-27`) | 1. Bấm biểu tượng cài đặt bên trái thanh địa chỉ → Cài đặt trang web → Vị trí → Cho phép. 2. Nếu vẫn chưa được: Cài đặt iPhone → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Trang web Safari → Khi dùng ứng dụng. | 1. Tap the icon to the left of the address bar → Website Settings → Location → Allow. 2. If still blocked: iPhone Settings → Privacy & Security → Location Services → Safari Websites → While Using the App. |
| MSG-MAP-024 | Hướng dẫn khi mở bằng trình duyệt trong ứng dụng Zalo/Messenger (`OD-MAP-27`) | Trình duyệt trong ứng dụng này có thể chặn vị trí. Hãy chọn mở trang bằng Safari hoặc Chrome để dùng định vị chính xác. | This in-app browser may block location access. Open this page in Safari or Chrome for accurate positioning. |
| MSG-MAP-025 | Hướng dẫn bật quyền trên Android Chrome / trình duyệt khác (`OD-MAP-27`) | Bấm biểu tượng cài đặt / ổ khóa trên thanh địa chỉ → Quyền → Vị trí → Cho phép, rồi bấm Thử lại. | Tap the settings / lock icon in the address bar → Permissions → Location → Allow, then tap Retry. |

## 6. Non-functional requirements & Acceptance criteria

- **SC-MAP-001 (Offline & Hybrid fallback):** Mở ứng dụng lần đầu có mạng, sau đó tắt mạng hoàn toàn: bong bóng vẫn mở được màn bản đồ, nền bản đồ vùng Cúc Phương, nhãn đường, mọi điểm dừng có tọa độ ở §5.3, mô tả song ngữ và trạng thái đã quét hiển thị đầy đủ; ảnh đại diện hiện đủ khi trước đó đã mở bản đồ lúc có mạng hoặc đã bắt đầu chuyến lúc có mạng và tải sẵn xong, nếu chưa thì hiện khung pin không ảnh (`OD-MAP-20`); **0 request ra domain bản đồ ngoài khi offline**. Khi có mạng mà nguồn bản đồ online lỗi/quá giờ, tự fallback về bản đồ offline Cúc Phương mà không hiện lỗi màn hình (`OD-MAP-24`).
- **SC-MAP-002 (Bong bóng mờ tại chỗ):** Sau 3 giây không thao tác, bong bóng đứng nguyên ở mép và giảm độ mờ (`opacity`) thay vì trượt núp nửa ra ngoài; khi kéo hoặc chạm thì sáng rõ lại ngay.
- **SC-MAP-003 (Sóng 1 lần ở QR đầu tiên):** Quét QR #1 của điểm dừng A → hiện chấm báo → mở bản đồ thấy A sáng + sóng 1 lần + hết chấm báo; quét QR #2 của cùng điểm dừng A → không hiện chấm báo, mở bản đồ chạy lại sóng 1 lần (`OD-MAP-21`).
- **SC-MAP-004 (GPS cục bộ):** Mở bản đồ lần đầu (chưa cấp quyền) hiện hộp thoại Mila hỏi 1 lần cho cả quét trong app và quét tự do (`OD-MAP-26`); không hiện thanh GPS cố định khi tắt hoặc đang hiện chấm xanh bình thường (`OD-MAP-27`); khi bật ở chế độ online bay tới vị trí hiện tại trên bản đồ Việt Nam kể cả ngoài Vườn (`OD-MAP-25`); ở chế độ offline ngoài Vườn giữ khung Vườn + hiện thông báo gọn đóng được; khi bị từ chối quyền hiện nút Thử lại + hướng dẫn theo thiết bị; đóng bản đồ dừng `watchPosition`; không ghi tọa độ vào storage/log/Sentry.
- **SC-MAP-005 (Hiệu năng):** Thư viện bản đồ tách chunk lazy, không làm giảm điểm Lighthouse Mobile hiện có và không làm tăng CLS.
- **SC-MAP-006 (Khung nhìn sạch & Bottom sheet song ngữ):** Trên màn điện thoại dọc (ví dụ `390 × 844`), mở Toàn cảnh không lộ khoảng trắng ngoài rìa tile ở cả 4 cạnh; bấm bất kỳ điểm dừng nào trên thanh cuộn ngang đều phóng tới đúng điểm đó và mở bottom sheet; chuyển ngôn ngữ VI ↔ EN cập nhật ngay tên điểm, thanh cuộn ngang, mô tả và lưới thông tin nhanh của các điểm đã có dữ liệu tĩnh (mẫu 3 điểm: Khu hồ Mạc, Động Người Xưa, Rừng nguyên sinh cây Đăng).

## 7. Recorded User Decisions (2026-12-11)

| ID | Nội dung | Quyết định đã chốt |
|---|---|---|
| OD-MAP-01 | Bong bóng bản đồ | Kéo thả 1 ngón, tự hút vào mép trái/phải, không có thao tác kéo để tắt |
| OD-MAP-02 | Chạm khi lấp ló | 2 chạm: chạm lần 1 hiện đầy đủ, chạm lần 2 mới mở bản đồ *(đã thay bởi OD-MAP-12: không còn lấp ló, chạm 1 lần khi đang mờ mở thẳng bản đồ)* |
| OD-MAP-03 | Phóng to / thu nhỏ | Chỉ dùng cử chỉ tay (2 ngón, chạm 2 lần) + nút "Toàn cảnh"; bỏ nút `+/-` |
| OD-MAP-04 | Nguồn tọa độ | Phương án B — cấu hình tĩnh 11 điểm ở frontend trước, chưa sửa DB/M03; chủ dự án cung cấp tọa độ khi bắt đầu code |
| OD-MAP-05 | Điểm hiển thị & khớp tên | Luôn hiện cả ~11 điểm (không đánh số thứ tự); khớp trạng thái đã quét theo tên tiếng Việt của M03 *(phần khớp đã thay bởi OD-MAP-10)* |
| OD-MAP-06 | Chế độ offline | Chạy 100% khi mất mạng; tải sẵn gói bản đồ ở lần mở đầu cho mọi khách |
| OD-MAP-07 | Đường mòn | Chấp nhận dữ liệu đường mòn có sẵn trên OpenStreetMap |
| OD-MAP-08 | GPS ngoài vùng Vườn | Giữ khung Vườn và hiện thông báo ngắn ngoài khu vực VQG Cúc Phương |
| OD-MAP-09 | Chấm báo & sóng theo điểm dừng | Kích hoạt 1 lần duy nhất ở mã QR bất kỳ đầu tiên của điểm dừng đó; các mã QR sau của cùng điểm dừng không kích hoạt lại *(phần sóng đã thay bởi OD-MAP-21)* |
| OD-MAP-10 | Khóa khớp lượt ghé (2026-12-13) | Khớp theo `checkpointId` của M03 thay cho tên tiếng Việt, để đổi tên điểm dừng ở M03 không làm mất khớp; thay phần khớp tên của OD-MAP-05 |
| OD-MAP-11 | Danh sách điểm dừng (2026-12-13) | 17 điểm dừng của 7 tuyến đang hoạt động (thay số ~11 ước lượng ở OD-MAP-04/05); tọa độ lấy từ OpenStreetMap do chủ dự án xác nhận, 2 điểm chủ dự án cung cấp; 2 điểm chưa có tọa độ tạm không hiển thị trên bản đồ |
| OD-MAP-12 | Icon & trạng thái nghỉ của bong bóng (2026-12-15) | Dùng ảnh mẫu `icon map.png` do chủ dự án cung cấp (cắt nén vào `assets/icons/map-bubble-icon.png`); sau 3 giây không tương tác, bong bóng đứng nguyên vị trí ở mép và mờ nhẹ tại chỗ (giảm `opacity` + bóng mờ), không núp nửa ra khỏi mép màn hình |
| OD-MAP-13 | Khung bản đồ không khoảng trắng & độ nét (2026-12-15) | Kẹp khung nhìn/`maxBounds` gọn trong vùng tile có dữ liệu để màn điện thoại không thừa khoảng trắng; nâng độ tương phản màu, nét đường, cỡ chữ trong `style.json` và giới hạn mức overzoom hợp lý |
| OD-MAP-14 | Thanh GPS nổi & thanh lướt chọn nhanh checkpoint (2026-12-15) | Chuyển dòng trạng thái GPS sang dạng viên thuốc nổi (`floating pill`) trên bản đồ; thêm thanh cuộn ngang liệt kê các điểm dừng để du khách lướt và chạm phóng thẳng tới điểm dừng đó |
| OD-MAP-15 | Ảnh đại diện QR & mô tả cứng song ngữ (2026-12-15) | Gắn tĩnh ảnh lấy từ các QR của điểm dừng (nén `.webp` cho marker pin và carousel) cùng mô tả/tiện ích/thông tin nhanh song ngữ `{ vi, en }` ở frontend (không sửa DB/M03), hiển thị theo `LanguagePreference`; làm mẫu trước 3 điểm dừng (*Khu hồ Mạc*, *Động Người Xưa*, *Rừng nguyên sinh cây Đăng*) để thành viên cùng nhóm mở rộng cho các điểm còn lại theo cùng chuẩn |
| OD-MAP-16 | Khóa xoay ở Toàn cảnh & giới hạn góc xoay (2026-12-16) | Khóa xoay bản đồ khi xem Toàn cảnh để không bao giờ lộ khoảng trắng ngoài rìa tile; chỉ bật xoay 2 ngón trong giới hạn an toàn `±45°` khi đang chọn 1 điểm hoặc zoom sâu `≥ 13.5` |
| OD-MAP-17 | Gamification điểm đã quét & bỏ dòng khoảng cách ước tính (2026-12-16) | Nâng hiệu ứng điểm đã quét thành huy hiệu chinh phục (viền vàng–xanh, hào quang, sóng kép + tia sao mở khóa 1 lần, huy hiệu tiến độ `X/15`); bỏ dòng `"Approx. ... away"` / `"Cách ước tính ..."` khỏi Bottom Sheet |
| OD-MAP-18 | Ghi nhận hiệu ứng điểm đã quét cho khách tự do (2026-12-16) | Khi khách quét QR tự do hợp lệ (không theo tuyến), lưu cục bộ `checkpointId` vào kho UI riêng của Park Map trong `localStorage` (`cpq.map.freeScans.v1`) để bản đồ vẫn hiện chấm báo, sáng huy hiệu và chạy hiệu ứng mở khóa 1 lần; tuyệt đối không ghi vào 3 store M02 và không đồng bộ về M03 (`BR-M02-012`) |
| OD-MAP-19 | Bong bóng giữa mép phải, mờ sâu hơn & nhãn pill không đè pin (2026-12-16) | Vị trí đầu tiên của bong bóng ở mép phải, chính giữa dọc (`yRatio = 0.5`); trạng thái nghỉ sau 3s mờ sâu hơn (`opacity: 0.28`) để tránh cản tầm nhìn; pin ảnh neo mũi nhọn (`anchor: 'bottom'`) với nhãn thẻ pill đặt tách hẳn dưới mũi nhọn |
| OD-MAP-20 | Ảnh điểm dừng lưu trên máy, bỏ icon lá (2026-12-17) | Không hiện giao diện chấm tròn icon lá ở bất kỳ lúc nào. Mỗi điểm lưu trên máy một ảnh đại diện đã thu nhỏ (byte ảnh trong Cache Storage riêng, không phải signed URL, không qua runtime cache của Workbox) để mở bản đồ có ảnh ngay và vẫn có ảnh khi mất mạng. Lưu khi mở bản đồ lúc có mạng, và tải sẵn tối đa 1 lần/ngày khi đang có chuyến (bỏ qua khi máy bật tiết kiệm dữ liệu); có mạng thì cập nhật ảnh đã đổi ở M03 |
| OD-MAP-21 | Quét lại điểm đã ghi nhận (2026-12-17) | Không cần chấm báo, nhưng lần mở bản đồ kế tiếp chạy lại sóng tại điểm đó; áp dụng cho mã QR khác hoặc cùng mã của điểm |
| OD-MAP-22 | Quét điểm ngoài tuyến khi đang có chuyến (2026-12-17) | Vẫn ghi nhận trên bản đồ và có hiệu ứng như điểm thuộc tuyến; lưu cục bộ theo phiên (`cpq.map.tripScans.v1`), không tạo lượt ghé, không đổi hành trình, không đồng bộ M03 (`BR-M02-008`). Khi mất mạng dùng bảng mã QR → điểm dừng đã lưu (`cpq.map.qrIndex.v1`) |
| OD-MAP-23 | Phân biệt điểm quét gần nhất (2026-12-17) | Điểm quét gần nhất có màu và hiệu ứng riêng kèm chú thích, để khách mở lại web biết mình vừa quét điểm nào; các điểm đã quét trước đó giữ hiệu ứng hiện tại. Lưu cục bộ `cpq.map.lastScan.v1`; tính mọi lần quét được ghi nhận trên bản đồ, kể cả quét lại. Giảm chuyển động: giữ màu và chú thích, không chạy quầng |
| OD-MAP-24 | Bản đồ Hybrid toàn Việt Nam khi online + Cúc Phương offline nâng độ nét (2026-12-19) | Khi có mạng nạp nền vector OpenFreeMap `liberty` (`https://tiles.openfreemap.org/styles/liberty`, `maxBounds` Việt Nam, `maxZoom` 18,5, xoay tự do) để bản đồ sắc nét và bao phủ toàn Việt Nam; khi mất mạng hoặc nguồn ngoài lỗi/quá giờ tự động chuyển sang gói offline `cuc-phuong.pmtiles` (nâng độ tương phản, bật lớp `landcover`/`pois`, `maxZoom` 18, kẹp `maxBounds` Vườn), bảo đảm 0 request ngoài lúc offline. Cập nhật phần nguồn nền của `OD-MAP-06`, `OD-MAP-13`, `OD-MAP-16` |
| OD-MAP-25 | Bay tới vị trí hiện tại toàn Việt Nam khi online (2026-12-19) | Ở chế độ online, nút **Vị trí của tôi** bay thẳng tới chấm xanh hiện tại trên toàn bản đồ Việt Nam (ví dụ Hà Nội), không khóa cứng trong khung Cúc Phương; nút **Toàn cảnh** đưa về khung VQG Cúc Phương. Chỉ giữ hành vi không bay + báo `MSG-MAP-008` của `OD-MAP-08` khi đang ở chế độ offline ngoài phạm vi Vườn |
| OD-MAP-26 | Hộp thoại mềm Mila hỏi bật vị trí lần đầu (2026-12-19) | Khi mở bản đồ lần đầu mà quyền chưa phải `granted` (cả quét trong app lẫn quét tự do `/q/...`), hiện hộp thoại Mila (`ma-02-map-240.webp`, tự bỏ ảnh nếu công tắc mascot tắt) hỏi xác nhận bật vị trí với 2 nút "Bật vị trí" (gọi geolocation đồng bộ trong sự kiện chạm) và "Để sau". Lưu cờ UI `cpq.map.gpsPromptSeen.v1` trong `localStorage` để chỉ hỏi 1 lần, tuyệt đối không lưu tọa độ (`FR-MAP-012`) |
| OD-MAP-27 | Bỏ thanh GPS cố định & hướng dẫn bật quyền theo thiết bị (2026-12-19) | Ẩn hoàn toàn thanh GPS cố định ở trạng thái tắt (`off`) và đang hiện vị trí bình thường (`on`) để trả không gian bản đồ (nút tròn "Vị trí của tôi" thể hiện trực quan trạng thái tắt/đang tìm/đang bật/lỗi). Chỉ hiện thẻ thông báo gọn có nút đóng khi đang định vị, khi offline ngoài Vườn, hoặc khi gặp lỗi (kèm nút "Thử lại" và "Cách bật" hiển thị đúng hướng dẫn cho iPhone Safari, In-App Browser Zalo/Messenger, hoặc Android Chrome). Tự bật định vị nếu `Permissions API` báo đã `granted` và tự dự phòng `enableHighAccuracy: false` khi bị timeout trong nhà |
