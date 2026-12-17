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
  },
};

export function mapMessages(language: MapLanguage): MapMessages {
  return MESSAGES[language];
}
