# Function List Park Map — Bản đồ VQG Cúc Phương cho M01 và M02

## 1. Document information

| Field | Value |
|---|---|
| Capability | Park Map — Bản đồ tham khảo đồng hành trên màn du khách M01 và M02 |
| Source spec | [spec-Map.md](../spec/spec-Map.md), v1.0 |
| Updated | 2026-12-11 |
| Purpose | Functional decomposition cho phần frontend du khách (không backend, không M03) |
| Priority rule | Đề xuất Priority **Could**; sub-function kế thừa priority của function cha. |

## 2. Function hierarchy

| Function ID | Function | Outcome |
|---|---|---|
| FN-MAP-001 | Floating Map Bubble | Bong bóng bản đồ nổi trên màn du khách M01/M02, kéo thả theo mép, thu lấp ló sau 3s, 2 chạm khi lấp ló, ẩn đúng ngữ cảnh và hiện chấm báo điểm mới. |
| FN-MAP-002 | Offline Park Map Viewer | Màn bản đồ toàn màn hình chạy 100% offline bằng PMTiles đóng gói sẵn, hỗ trợ thao tác tay, la bàn, toàn cảnh, VI/EN và ghi nguồn OSM. |
| FN-MAP-003 | Static Checkpoints & QR Visit Highlight | Hiển thị 17 điểm dừng tĩnh, khớp `checkpointId` với lượt ghé M02, sáng và chạy sóng 1 lần ở QR đầu tiên của mỗi điểm dừng, xem thẻ tóm tắt điểm. |
| FN-MAP-004 | Local-Only GPS Position | Định vị GPS theo yêu cầu của du khách trên thiết bị, báo khi ngoài vùng Vườn, dừng khi đóng/ẩn trang và không lưu/gửi tọa độ. |

## 3. Detailed function list

### FN-MAP-001 — Floating Map Bubble

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-001-01 | Hiển thị bong bóng nổi trên màn du khách. | Route thuộc M01 hoặc M02 | Nút tròn icon bản đồ ở mép trái/phải | Ẩn ở `/admin/*`, `LanguageGate`, `MascotIntro`, camera QR, khi có `Dialog` mở | FR-MAP-001 |
| SF-MAP-001-02 | Kéo thả và hút mép. | Con trỏ kéo vượt ~8 px | Di chuyển trong vùng giữa AppBar và TabBar, thả tay hút mép gần nhất, lưu `localStorage` | Không có thao tác kéo để tắt | FR-MAP-002 |
| SF-MAP-001-03 | Thu lấp ló và 2 chạm. | Không tương tác 3 giây; chạm/kéo | Thu lộ một nửa; chạm 1 hiện đủ + reset 3s; chạm 2 mở bản đồ | Kéo từ lúc lấp ló mở rộng và di chuyển ngay | FR-MAP-003 |
| SF-MAP-001-04 | Hỗ trợ truy cập bàn phím. | Focus + Enter/Space | Mở bản đồ | Nhãn đọc VI/EN theo ngôn ngữ hiện hành | FR-MAP-004 |

### FN-MAP-002 — Offline Park Map Viewer

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-002-01 | Mở/đóng bản đồ giữ nguyên trạng thái màn cũ. | Chạm mở; bấm Đóng, Esc hoặc Back | Overlay toàn màn hình; đóng trả về đúng màn trước | Không làm mất dữ liệu đang nhập/cuộn | FR-MAP-005 |
| SF-MAP-002-02 | Tương tác bản đồ và 3 nút điều khiển. | Kéo, zoom 2 ngón, chạm 2 lần, xoay 2 ngón; bấm La bàn / Vị trí của tôi / Toàn cảnh | Khung bản đồ khóa trong `maxBounds` Vườn; La bàn chỉ hiện khi `bearing ≠ 0` | Không có nút `+/-`; luôn hiện `"© OpenStreetMap"` | FR-MAP-006, 007 |
| SF-MAP-002-03 | Chạy 100% offline và nạp lazy. | Lần mở app đầu tiên; lần mở bản đồ đầu tiên | Tài nguyên PMTiles + glyphs trong precache; chunk `map` nạp lazy | Không gọi domain bản đồ ngoài | FR-MAP-013 |

### FN-MAP-003 — Static Checkpoints & QR Visit Highlight

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-003-01 | Hiển thị 17 điểm dừng tĩnh. | Mở bản đồ | Chấm tròn icon lá + nhãn VI/EN, không số thứ tự | Không hiển thị trạng thái tạm đóng của M03 | FR-MAP-007, 008 |
| SF-MAP-003-02 | Khớp lượt ghé M02 theo `checkpointId` (OD-MAP-10). | Phiên `DANG_DIEN_RA` và `CheckpointVisit` | Điểm đã quét sáng + dấu tích + quầng sáng | `checkpointId` không có trong danh sách tĩnh thì không hiện, build thử cảnh báo; không phiên thì không sáng | FR-MAP-009 |
| SF-MAP-003-03 | Chấm báo và sóng 1 lần duy nhất cho mỗi điểm dừng. | Lần đầu điểm dừng có `CheckpointVisit` (QR bất kỳ đầu tiên) | Chấm báo trên bong bóng; mở bản đồ chạy sóng 2–3 nhịp rồi dừng và đánh dấu đã xem | QR thứ 2+ cùng điểm dừng không kích hoạt lại; tắt motion thì không chạy sóng | FR-MAP-010 |
| SF-MAP-003-04 | Xem thẻ điểm dừng. | Chạm vào chấm điểm dừng | Thẻ nhỏ ở đáy: tên, `"Đã quét QR"` / `"Chưa quét"`, khoảng cách chim bay nếu GPS bật | Không ghi "đã đến"; không có nút mở thuyết minh | FR-MAP-008 |

### FN-MAP-004 — Local-Only GPS Position

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-004-01 | Bật/tắt định vị theo yêu cầu. | Mặc định tắt; bấm `"Bật vị trí"` hoặc nút Vị trí của tôi | Gọi `watchPosition`, vẽ chấm xanh + vòng sai số | Chỉ theo dõi khi bản đồ mở và trang hiện; đóng/ẩn dừng ngay | FR-MAP-011 |
| SF-MAP-004-02 | Xử lý ngoài vùng Vườn và lỗi GPS. | Tọa độ ngoài `maxBounds`; từ chối quyền / timeout / lỗi tín hiệu | Giữ khung Vườn và hiện thông báo ngắn; bản đồ vẫn dùng được | Không check-in GPS, không lưu/gửi tọa độ | FR-MAP-011, 012 |
