// Chữ tiếng Việt của M02 (research R-14). Nhóm `notice` và `endPrompt` chép nguyên văn spec-M02 §5.1 "Fixed visitor
// messages"; các nhóm còn lại chép nguyên văn bảng copy của screen spec SCR-M02-001…004.
// Không chuỗi nào được nói "đã đến"/"có mặt": lượt ghé chỉ nghĩa là đã quét QR (BR-M02-005; SC-M02-013).

export const vi = {
  // Tiêu đề màn: bảng copy SCR-M02-001 (E-SCR-M02-001-02) và SCR-M02-004
  screenTitle: {
    trip: 'Chuyến đi',
    // SCR-M02-004: tên sản phẩm, giữ nguyên ở hai ngôn ngữ
    qrLink: 'Cúc Phương Quest',
  },
  // spec-M02 §5.1 "Fixed visitor messages"
  notice: {
    temporarilyClosed: 'Khu vực này đang tạm đóng. Vui lòng dừng lại hoặc quay về theo hướng dẫn của Ban Quản lý.',
    invalid: 'Mã không còn hiệu lực hoặc không tồn tại.',
    noOfflineResource: 'Chưa có nội dung offline cho điểm này.',
    sourceFailureInJourney: 'Chưa tải được nội dung mới. Đang dùng nội dung đã lưu nếu có.',
    connectionNeeded: 'Cần có kết nối mạng để kiểm tra mã QR này.',
    autoEndedCompleted: 'Chuyến đi trước đã tự kết thúc và được ghi là hoàn thành.',
    autoEndedAbandoned: 'Chuyến đi trước đã tự kết thúc vì đã quá 24 giờ.',
    freeVisitor:
      'Bạn đang xem tự do, lượt quét này không được ghi vào chuyến đi. Muốn ghi lại hành trình, hãy chọn tuyến.',
    cameraUnavailable:
      'Không dùng được camera. Hãy cho phép truy cập camera hoặc quét mã bằng ứng dụng máy ảnh của điện thoại.',
    sessionStartHint: 'Trong chuyến đi, hãy quét bằng nút Quét trong ứng dụng để lượt ghé được ghi lại.',
  },
  // spec-M02 §5.1 (v3.4): câu hỏi kết thúc chuyến theo số điểm đã quét mã, và hai nút
  endPrompt: {
    allScanned: ({ n }: { n: number }) => `Bạn đã quét mã ở tất cả ${n} điểm. Kết thúc chuyến đi?`,
    someLeft: ({ r }: { r: number }) => `Bạn còn ${r} điểm chưa quét mã. Vẫn kết thúc chuyến đi?`,
    end: 'Kết thúc',
    continue: 'Đi tiếp',
  },
  // SCR-M02-001
  trip: {
    scan: 'Quét QR',
    scanned: 'Đã quét QR',
    lookingUp: 'Đang kiểm tra mã QR…',
    visitRecorded: 'Đã ghi nhận lượt quét.',
    replaceFailed: 'Chưa bắt đầu được chuyến mới. Chuyến hiện tại vẫn đang chạy.',
    previousTripSyncError: 'Chuyến đi trước không gửi được về hệ thống. Chuyến đi vẫn được lưu trên thiết bị này.',
    // Nút Finish (E-SCR-M02-001-19)
    finish: 'Kết thúc chuyến',
    // Thẻ quét đủ (E-SCR-M02-001-27; CHG-MASCOT-2026-11-27-08)
    allScanned: ({ n }: { n: number }) => `Bạn đã quét đủ ${n}/${n} điểm!`,
  },
  // Nút đóng toast dùng chung (bảng copy SCR-M02-001, 2026-11-21)
  toast: {
    close: 'Đóng thông báo',
  },
  // SCR-M02-001: journey và scanner
  journey: {
    heading: 'Hành trình',
    notScanned: 'Chưa quét',
    progress: ({ scanned, total }: { scanned: number; total: number }) => `Đã quét QR: ${scanned}/${total} điểm`,
    // Thẻ tuyến và điểm tiếp theo (E-SCR-M02-001-26, -07; CHG-MASCOT-2026-11-27-07)
    currentRoute: 'Tuyến đang đi',
    remaining: ({ r }: { r: number }) => `Còn ${r} điểm`,
    allScanned: 'Đã quét mã ở tất cả các điểm',
    next: 'Tiếp theo',
  },
  // Thông báo kết quả quét (E-SCR-M02-001-15, -16; E-SCR-M02-002-20; CHG-MASCOT-2026-11-27-09)
  scanNotice: {
    uncheckedTitle: 'Chưa kiểm tra được mã này',
    notCounted: 'Lượt quét chưa được tính.',
    notCountedJourney: 'Lượt quét chưa được tính. Hành trình bên dưới giữ nguyên.',
    retry: 'Thử lại',
  },
  scanner: {
    title: 'Quét mã QR',
    instruction: 'Đưa mã QR của điểm dừng vào khung.',
    close: 'Đóng camera',
    retry: 'Thử lại',
    // Nhãn điểm đang tìm và hướng dẫn bật camera (E-SCR-M02-001-10, -11; CHG-MASCOT-2026-11-27-08)
    lookingFor: ({ number, name }: { number: number; name: string }) => `Đang tìm điểm ${number} · ${name}`,
    howToTitle: 'Cách bật camera',
    steps: ['Mở Cài đặt của điện thoại hoặc trình duyệt', 'Cho phép ứng dụng dùng camera', 'Quay lại và bấm Thử lại'] as readonly string[],
  },
  // SCR-M02-001: handoff không dùng được
  handoff: {
    outdatedVersion: 'Dữ liệu chuyến đi này thuộc phiên bản cũ. Hãy chọn tuyến và bắt đầu lại.',
    alreadyUsed: 'Chuyến đi này đã được bắt đầu trước đó. Muốn đi lại, hãy chọn tuyến và bắt đầu lại.',
    expired: 'Lượt bắt đầu này đã hết hạn (quá 24 giờ). Hãy bắt đầu lại từ danh sách tuyến.',
    revoked: 'Tuyến này không còn nhận chuyến mới. Hãy chọn tuyến khác.',
    none: 'Chưa có chuyến đi để bắt đầu. Hãy chọn một tuyến.',
  },
  // SCR-M02-002
  content: {
    outdatedPackage: 'Nội dung này lấy từ gói tải trước đã cũ, có thể chưa phải bản mới nhất.',
    needsNetwork: 'Điểm này cần có mạng để xem nội dung.',
    needsNetworkSaved: 'Lượt ghé đã được lưu vào hành trình; hãy thử lại khi có mạng để xem nội dung chi tiết.',
    // Thẻ không có nội dung (E-SCR-M02-002-10, -13; CHG-MASCOT-2026-11-27-09)
    // Màn Tài nguyên đổi tên thành Cài đặt (2026-11-29); nút mở thẳng mục Tuyến đã tải về
    downloadHint: 'Khi có mạng, vào Cài đặt › Tuyến đã tải về để tải gói của tuyến này.',
    openResources: 'Mở Cài đặt',
    retry: 'Thử lại',
    mediaError: 'Không phát được tệp này.',
    play: 'Phát',
    pause: 'Dừng',
    scannedAt: ({ time }: { time: string }) => `Quét lúc ${time}`,
    back: 'Quay lại',
    audioLabel: ({ n }: { n: number }) => `Âm thanh ${n}`,
    videoLabel: ({ n }: { n: number }) => `Video ${n}`,
    galleryTitle: 'Thư viện ảnh',
    aboutTitle: ({ name }: { name: string }) => `Giới thiệu ${name}`,
    previousPhoto: 'Ảnh trước',
    nextPhoto: 'Ảnh tiếp',
  },
  // SCR-M02-003 (bảng copy v3.6; CHG-MASCOT-2026-11-28-10)
  end: {
    chipComplete: 'Hoàn thành hành trình',
    chipEnded: 'Đã kết thúc chuyến đi',
    title: 'Cảm ơn bạn đã đồng hành cùng Cúc Phương.',
    farewell: 'Hẹn gặp lại bạn trong những hành trình tiếp theo.',
    routeComplete: 'Bạn đã đi hết tuyến',
    routeYours: 'Tuyến của bạn',
    /** Sau phân số "{k}/{n}" in đậm của thẻ tóm tắt */
    visitedCount: 'điểm dừng đã tham quan',
    listTitle: 'Hành trình của bạn',
    visited: 'Đã tham quan',
    missed: 'Chưa ghé · lần sau nhé!',
    syncPending: 'Đang chờ gửi về hệ thống',
    syncSynced: 'Đã gửi về hệ thống',
    syncConflict: 'Chuyến đi này không gửi được về hệ thống. Chuyến đi vẫn được lưu trên thiết bị này.',
    suggestNext: 'Gợi ý tuyến tiếp theo',
    backToRoutes: 'Về danh sách tuyến',
  },
  // SCR-M02-004 (nút VI/EN là LanguageControl của M01; "Đang kiểm tra mã QR…" dùng `trip.lookingUp`)
  qrLink: {
    chooseRoute: 'Chọn tuyến',
  },
};

export type M02Messages = typeof vi;
