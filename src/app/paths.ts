/** Hằng path dùng chung giữa các module (plan M01 "Source Code"; research M01 R-03; 002 chốt `/trip`). */
export const PATHS = {
  catalog: '/',
  recommend: '/recommend',
  // Kết quả gợi ý là trang riêng của SCR-M01-002; tiêu chí không nằm trên URL (HC-007)
  recommendResults: '/recommend/results',
  // Id trong path là opaque (constitution); không bao giờ render id trong trang
  routeDetail: (routeId: string) => `/routes/${encodeURIComponent(routeId)}`,
  // Màn Cài đặt (SCR-M01-004; đổi tên từ "Tài nguyên" 2026-11-29), path giữ nguyên
  offline: '/offline',
  // SCR-M02-005 Quét QR, mở từ nút giữa của thanh tab M01 (2026-11-21)
  scan: '/scan',
  m02SessionEntry: '/trip',
} as const;

/** Id mục "Tuyến đã tải về" trên màn Cài đặt: M02 mở `/offline#downloads` để cuộn thẳng tới mục (2026-11-29). */
export const OFFLINE_DOWNLOADS_ANCHOR = 'downloads';
