// Bộ copy song ngữ của Park Map, đúng nguyên văn spec-Map §5.4 (MSG-MAP-001…017; specs/015-park-map tasks T031).
import type { MapLanguage } from '../../shared/map/index';

export type MapMessages = {
  /** MSG-MAP-001 */ openMap: string;
  /** MSG-MAP-002 */ title: string;
  /** MSG-MAP-003 */ closeMap: string;
  /** MSG-MAP-004 */ resetNorth: string;
  /** MSG-MAP-004 */ myLocation: string;
  /** MSG-MAP-004 */ overview: string;
  /** MSG-MAP-005, trước dấu "·" */ locationOff: string;
  /** MSG-MAP-005, sau dấu "·" (nút) */ turnOnLocation: string;
  /** MSG-MAP-006 */ locating: string;
  /** MSG-MAP-007 */ showingLocation: string;
  /** MSG-MAP-008 */ outsidePark: string;
  /** MSG-MAP-009 */ permissionDenied: string;
  /** MSG-MAP-010 */ locationUnavailable: string;
  /** MSG-MAP-011 */ scanned: string;
  /** MSG-MAP-012 */ notScanned: string;
  /** MSG-MAP-016, chú thích trên pin */ latestScan: string;
  /** MSG-MAP-017, trên bottom sheet và nhãn đọc */ latestScanFull: string;
  /** MSG-MAP-013 */ approxDistance: (distance: string) => string;
  /** MSG-MAP-014 */ mapUnavailable: string;
  /** MSG-MAP-015 */ allCheckpoints: string;
  /** MSG-MAP-015 */ checkpointsNav: string;
  /** MSG-MAP-015 */ closeCard: string;
  /** MSG-MAP-015 */ bestTime: string;
  /** MSG-MAP-015 */ difficulty: string;
  /** MSG-MAP-015 */ ticket: string;
  /** MSG-MAP-015 */ facilities: string;
  /** OD-MAP-17 */ discoveredProgress: (visited: number, total: number) => string;
  /** MSG-MAP-018 */ promptTitle: string;
  /** MSG-MAP-019 */ promptBody: string;
  /** MSG-MAP-005 */ promptAccept: string;
  /** MSG-MAP-020 */ promptLater: string;
  /** MSG-MAP-021 */ retry: string;
  /** MSG-MAP-021 */ howToEnable: string;
  /** MSG-MAP-022 */ dismissNotice: string;
  /** MSG-MAP-023 */ guideIosSteps: readonly [string, string];
  /** MSG-MAP-024 */ guideInAppText: string;
  /** MSG-MAP-025 */ guideAndroidText: string;
  /** MSG-MAP-025 */ guideOtherText: string;
};

const MESSAGES: Record<MapLanguage, MapMessages> = {
  vi: {
    openMap: 'Mở bản đồ',
    title: 'Bản đồ VQG Cúc Phương',
    closeMap: 'Đóng bản đồ',
    resetNorth: 'Quay về hướng Bắc',
    myLocation: 'Vị trí của tôi',
    overview: 'Toàn cảnh',
    locationOff: 'Vị trí đang tắt',
    turnOnLocation: 'Bật vị trí',
    locating: 'Đang xác định vị trí…',
    showingLocation: 'Đang hiện vị trí của bạn',
    outsidePark: 'Bạn đang ở ngoài khu vực phạm vi',
    permissionDenied: 'Trình duyệt chưa được cấp quyền vị trí',
    locationUnavailable: 'Không lấy được vị trí lúc này',
    scanned: 'Đã quét QR',
    notScanned: 'Chưa quét',
    latestScan: 'Vừa quét',
    latestScanFull: 'Điểm bạn quét gần nhất',
    approxDistance: (distance) => `Cách ước tính ${distance}`,
    mapUnavailable: 'Thiết bị không hiển thị được bản đồ lúc này',
    allCheckpoints: 'Tất cả',
    checkpointsNav: 'Chọn nhanh điểm dừng',
    closeCard: 'Đóng thông tin điểm dừng',
    bestTime: 'Thời điểm đẹp nhất',
    difficulty: 'Độ khó',
    ticket: 'Vé tham quan',
    facilities: 'Tiện ích',
    discoveredProgress: (visited, total) => `Đã khám phá ${visited}/${total} điểm dừng`,
    promptTitle: 'Bật vị trí để xem bạn đang ở đâu nhé?',
    promptBody: 'Mila sẽ hiện chấm xanh ngay trên bản đồ giúp bạn dễ định hướng. Vị trí chỉ hiện trên máy bạn, không lưu lại và không gửi đi đâu.',
    promptAccept: 'Bật vị trí',
    promptLater: 'Để sau',
    retry: 'Thử lại',
    howToEnable: 'Cách bật',
    dismissNotice: 'Đóng thông báo vị trí',
    guideIosSteps: [
      '1. Bấm biểu tượng cài đặt bên trái thanh địa chỉ → Cài đặt trang web → Vị trí → Cho phép.',
      '2. Nếu vẫn chưa được: Cài đặt iPhone → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Trang web Safari → Khi dùng ứng dụng.',
    ],
    guideInAppText: 'Trình duyệt trong ứng dụng này có thể chặn vị trí. Hãy mở trang bằng Safari hoặc Chrome để dùng định vị chính xác.',
    guideAndroidText: 'Bấm biểu tượng cài đặt / ổ khóa trên thanh địa chỉ → Quyền → Vị trí → Cho phép, rồi bấm Thử lại.',
    guideOtherText: 'Bấm biểu tượng cài đặt / ổ khóa trên thanh địa chỉ → cho phép quyền Vị trí cho trang này, rồi bấm Thử lại.',
  },
  en: {
    openMap: 'Open map',
    title: 'Cuc Phuong Park Map',
    closeMap: 'Close map',
    resetNorth: 'Reset north',
    myLocation: 'My location',
    overview: 'Overview',
    locationOff: 'Location is off',
    turnOnLocation: 'Turn on location',
    locating: 'Locating…',
    showingLocation: 'Showing your location',
    outsidePark: 'You are outside the park area',
    permissionDenied: 'Location permission was denied',
    locationUnavailable: 'Unable to get your location right now',
    scanned: 'QR scanned',
    notScanned: 'Not scanned yet',
    latestScan: 'Last scan',
    latestScanFull: 'Your latest scan',
    approxDistance: (distance) => `Approx. ${distance} away`,
    mapUnavailable: 'Map cannot be displayed on this device right now',
    allCheckpoints: 'All',
    checkpointsNav: 'Quick-jump checkpoints',
    closeCard: 'Close checkpoint details',
    bestTime: 'Best Time',
    difficulty: 'Difficulty',
    ticket: 'Ticket',
    facilities: 'Facilities',
    discoveredProgress: (visited, total) => `${visited}/${total} stops discovered`,
    promptTitle: 'Turn on location to see where you are?',
    promptBody: 'Mila will show a blue dot on the map to help you orient yourself. Your location stays on your device and is never stored or sent anywhere.',
    promptAccept: 'Turn on location',
    promptLater: 'Not now',
    retry: 'Retry',
    howToEnable: 'How to enable',
    dismissNotice: 'Dismiss location notice',
    guideIosSteps: [
      '1. Tap the icon to the left of the address bar → Website Settings → Location → Allow.',
      '2. If still blocked: iPhone Settings → Privacy & Security → Location Services → Safari Websites → While Using the App.',
    ],
    guideInAppText: 'This in-app browser may block location access. Open this page in Safari or Chrome for accurate positioning.',
    guideAndroidText: 'Tap the settings / lock icon in the address bar → Permissions → Location → Allow, then tap Retry.',
    guideOtherText: 'Tap the settings / lock icon in the address bar → allow Location for this site, then tap Retry.',
  },
};

export function mapMessages(language: MapLanguage): MapMessages {
  return MESSAGES[language];
}
