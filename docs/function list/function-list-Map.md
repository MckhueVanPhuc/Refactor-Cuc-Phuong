# Function List Park Map — Bản đồ VQG Cúc Phương cho M01 và M02

## 1. Document information

| Field | Value |
|---|---|
| Capability | Park Map — Bản đồ tham khảo đồng hành trên màn du khách M01 và M02 |
| Source spec | [spec-Map.md](../spec/spec-Map.md), v1.6 |
| Updated | 2026-12-19 |
| Purpose | Functional decomposition cho phần frontend du khách (không backend, không M03) |
| Priority rule | Đề xuất Priority **Could**; sub-function kế thừa priority của function cha. |

## 2. Function hierarchy

| Function ID | Function | Outcome |
|---|---|---|
| FN-MAP-001 | Floating Map Bubble | Bong bóng bản đồ nổi (icon do chủ dự án cung cấp) trên màn du khách M01/M02, kéo thả theo mép, mờ nhẹ tại chỗ sau 3s (không núp nửa mép), ẩn đúng ngữ cảnh và hiện chấm báo điểm mới. |
| FN-MAP-002 | Offline Park Map Viewer | Màn bản đồ toàn màn hình Hybrid (`OD-MAP-24`): online toàn Việt Nam (OpenFreeMap `liberty`), offline 100% bằng PMTiles Cúc Phương đóng gói sẵn (nâng độ nét), thanh lướt ngang chọn nhanh điểm dừng, thẻ GPS gọn chỉ hiện khi cần (`OD-MAP-27`), hỗ trợ thao tác tay, la bàn, toàn cảnh, VI/EN và ghi nguồn OSM/OpenFreeMap. |
| FN-MAP-003 | Static Checkpoints & QR Visit Highlight | Hiển thị 17 điểm dừng tĩnh dạng marker ảnh đại diện (ảnh lưu trên máy), khớp `checkpointId` với lượt ghé M02 và các lần quét ghi nhận cục bộ, sáng và chạy sóng sau mỗi lần quét, mở bottom sheet chi tiết song ngữ VI/EN tĩnh kèm ảnh từ QR. |
| FN-MAP-004 | Local-Only GPS Position | Định vị GPS theo yêu cầu của du khách trên thiết bị, báo khi ngoài vùng Vườn, dừng khi đóng/ẩn trang và không lưu/gửi tọa độ. |

## 3. Detailed function list

### FN-MAP-001 — Floating Map Bubble

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-001-01 | Hiển thị bong bóng nổi trên màn du khách. | Route thuộc M01 hoặc M02 | Nút tròn icon bản đồ ở mép trái/phải | Ẩn ở `/admin/*`, `LanguageGate`, `MascotIntro`, camera QR, khi có `Dialog` mở | FR-MAP-001 |
| SF-MAP-001-02 | Kéo thả và hút mép. | Con trỏ kéo vượt ~8 px | Di chuyển trong vùng giữa AppBar và TabBar, thả tay hút mép gần nhất, lưu `localStorage` | Không có thao tác kéo để tắt | FR-MAP-002 |
| SF-MAP-001-03 | Tự mờ nhẹ tại chỗ khi nghỉ (OD-MAP-12). | Không tương tác 3 giây; chạm/kéo | Đứng nguyên vị trí ở mép, giảm độ mờ `opacity` + bóng mờ; tương tác làm sáng rõ lại ngay | Không trượt núp nửa ra mép màn hình; kéo di chuyển ngay (quy tắc 1 chạm vs 2 chạm khi mờ theo spec-Map US-MAP-01) | FR-MAP-003 |
| SF-MAP-001-04 | Hỗ trợ truy cập bàn phím. | Focus + Enter/Space | Mở bản đồ | Nhãn đọc VI/EN theo ngôn ngữ hiện hành | FR-MAP-004 |

### FN-MAP-002 — Offline Park Map Viewer

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-002-01 | Mở/đóng bản đồ giữ nguyên trạng thái màn cũ. | Chạm mở; bấm Đóng, Esc hoặc Back | Overlay toàn màn hình; đóng trả về đúng màn trước | Không làm mất dữ liệu đang nhập/cuộn | FR-MAP-005 |
| SF-MAP-002-02 | Tương tác bản đồ, thanh chọn nhanh và 3 nút điều khiển (OD-MAP-13, 14, 24). | Kéo, zoom 2 ngón, chạm 2 lần, xoay 2 ngón; chạm chip điểm dừng trên thanh cuộn ngang; bấm La bàn / Vị trí của tôi / Toàn cảnh | Online mở `maxBounds` toàn Việt Nam & xoay tự do; offline kẹp gọn khung Vườn không khoảng trắng; chọn chip phóng tới điểm và mở bottom sheet; La bàn chỉ hiện khi `bearing ≠ 0` | Không có nút `+/-`; hiện ghi nguồn OpenFreeMap/OSM theo chế độ | FR-MAP-006, 007 |
| SF-MAP-002-03 | Hybrid online/offline và nạp lazy (OD-MAP-24). | Lần mở app đầu tiên; lần mở bản đồ đầu tiên | Online nạp OpenFreeMap `liberty` (timeout 4s fallback offline); offline dùng PMTiles + glyphs từ precache; chunk `map` nạp lazy | 0 request ra domain bản đồ ngoài khi offline | FR-MAP-013 |

### FN-MAP-003 — Static Checkpoints & QR Visit Highlight

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-003-01 | Hiển thị 17 điểm dừng tĩnh (OD-MAP-15). | Mở bản đồ | Marker pin ảnh đại diện từ QR, lưu trên máy để dùng offline (cùng khung pin khi đang tải hoặc chưa có ảnh — OD-MAP-20) + nhãn VI/EN, không số thứ tự | Không hiển thị trạng thái tạm đóng của M03 | FR-MAP-007, 008 |
| SF-MAP-003-02 | Khớp lượt ghé M02 theo `checkpointId` (OD-MAP-10). | Phiên `DANG_DIEN_RA` và `CheckpointVisit` | Điểm đã quét sáng + dấu tích + quầng sáng | `checkpointId` không có trong danh sách tĩnh thì không hiện, build thử cảnh báo; không phiên thì chỉ sáng điểm quét tự do (OD-MAP-18); điểm ngoài tuyến quét trong phiên cũng sáng (OD-MAP-22); điểm quét gần nhất có màu và chú thích riêng (OD-MAP-23) | FR-MAP-009 |
| SF-MAP-003-03 | Chấm báo ở lần quét đầu tiên; sóng sau mỗi lần quét (OD-MAP-21). | Lần đầu điểm dừng có `CheckpointVisit` (QR bất kỳ đầu tiên) | Chấm báo trên bong bóng; mở bản đồ chạy sóng 2–3 nhịp rồi dừng và đánh dấu đã xem | QR thứ 2+ cùng điểm dừng chỉ chạy lại sóng, không chấm báo; tắt motion thì không chạy sóng | FR-MAP-010 |
| SF-MAP-003-04 | Xem bottom sheet chi tiết điểm dừng (OD-MAP-15). | Chạm vào marker điểm dừng hoặc chọn trên thanh cuộn ngang | Phóng tới điểm và mở bottom sheet: tên, `"Đã quét QR"` / `"Chưa quét"`, khoảng cách chim bay nếu GPS bật; với điểm đã có dữ liệu tĩnh song ngữ (mẫu 3 điểm) hiện thêm ảnh carousel từ QR, chip tiện ích, mô tả và lưới thông tin nhanh 2×2 | Không ghi "đã đến"; không mở bài thuyết minh live QR M02; trường trống ẩn sạch | FR-MAP-008 |

### FN-MAP-004 — Local-Only GPS Position

| Sub-function ID | Behavior | Input / trigger | Output / state | Exception / guard | Source FR |
|---|---|---|---|---|---|
| SF-MAP-004-01 | Hộp thoại Mila hỏi bật vị trí lần đầu & theo dõi vị trí cục bộ (OD-MAP-26, 27). | Mở bản đồ lần đầu (chưa `granted`); hoặc bấm nút Vị trí của tôi / Thử lại | Hiện hộp thoại Mila 1 lần (cả quét trong app & quét tự do); gọi `watchPosition`, vẽ chấm xanh + vòng sai số, dự phòng trong nhà khi timeout; ẩn thanh GPS khi tắt/bật bình thường | Chỉ theo dõi khi bản đồ mở và trang hiện; đóng/ẩn dừng ngay; tự bật nếu đã `granted` | FR-MAP-011 |
| SF-MAP-004-02 | Xử lý ngoài vùng Vườn và lỗi quyền GPS theo thiết bị (OD-MAP-25, 27). | Tọa độ ngoài `PARK_BOUNDS`; từ chối quyền / timeout / lỗi tín hiệu | Online bay thẳng tới vị trí hiện tại trên bản đồ Việt Nam; offline giữ khung Vườn và hiện thẻ gọn đóng được; khi bị từ chối quyền hiện nút Thử lại + hướng dẫn iOS Safari / In-App / Android | Không check-in GPS, không lưu/gửi tọa độ | FR-MAP-011, 012 |
