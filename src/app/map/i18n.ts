// Bộ copy song ngữ của Park Map, đúng nguyên văn spec-Map §5.4 (MSG-MAP-001…014; specs/015-park-map tasks T031).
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
  /** MSG-MAP-013 */ approxDistance: (distance: string) => string;
  /** MSG-MAP-014 */ mapUnavailable: string;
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
    outsidePark: 'Bạn đang ở ngoài khu vực Vườn Quốc gia Cúc Phương',
    permissionDenied: 'Trình duyệt chưa được cấp quyền vị trí',
    locationUnavailable: 'Không lấy được vị trí lúc này',
    scanned: 'Đã quét QR',
    notScanned: 'Chưa quét',
    approxDistance: (distance) => `Cách ước tính ${distance}`,
    mapUnavailable: 'Thiết bị không hiển thị được bản đồ lúc này',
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
    outsidePark: 'You are outside Cuc Phuong National Park',
    permissionDenied: 'Location permission was denied',
    locationUnavailable: 'Unable to get your location right now',
    scanned: 'QR scanned',
    notScanned: 'Not scanned yet',
    approxDistance: (distance) => `Approx. ${distance} away`,
    mapUnavailable: 'Map cannot be displayed on this device right now',
  },
};

export function mapMessages(language: MapLanguage): MapMessages {
  return MESSAGES[language];
}
