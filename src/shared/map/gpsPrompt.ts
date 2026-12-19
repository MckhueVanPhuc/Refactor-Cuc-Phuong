// Cờ giao diện 1 lần cho hộp thoại Mila hỏi bật vị trí và nhận diện môi trường thiết bị để hiện hướng dẫn bật quyền
// đúng máy (spec-Map US-MAP-04, OD-MAP-26, OD-MAP-27). Chỉ lưu cờ boolean UI, tuyệt đối không lưu tọa độ (FR-MAP-012).

export const GPS_PROMPT_STORAGE_KEY = 'cpq.map.gpsPromptSeen.v1';

export type GpsPlatform = 'in-app' | 'ios-safari' | 'android' | 'other';

let memorySeen = false;

export function hasSeenGpsPrompt(): boolean {
  if (memorySeen) return true;
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(GPS_PROMPT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markGpsPromptSeen(): void {
  memorySeen = true;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(GPS_PROMPT_STORAGE_KEY, '1');
  } catch {
    // Trình duyệt ẩn danh / khóa storage: giữ cờ tạm trong phiên
  }
}

/** Chỉ test dùng. */
export function resetGpsPromptForTest(): void {
  memorySeen = false;
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(GPS_PROMPT_STORAGE_KEY);
  } catch {
    // Bỏ qua
  }
}

const KNOWN_IN_APP = /\b(Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|BytedanceWebview|TikTok|Messenger)\b/i;
const IOS_DEVICE = /\b(iPhone|iPad|iPod)\b/i;
const IOS_BROWSER = /\b(Safari|CriOS|FxiOS|EdgiOS)\//i;

export function detectGpsPlatform(userAgent: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): GpsPlatform {
  if (KNOWN_IN_APP.test(userAgent)) return 'in-app';
  if (IOS_DEVICE.test(userAgent)) {
    // WKWebView nhúng trên iOS có AppleWebKit nhưng không có token trình duyệt Safari/CriOS/FxiOS/EdgiOS
    if (/AppleWebKit/i.test(userAgent) && !IOS_BROWSER.test(userAgent)) return 'in-app';
    return 'ios-safari';
  }
  if (/\bAndroid\b/i.test(userAgent)) return 'android';
  return 'other';
}
