// Định dạng hiển thị của M01 (research R-18: deferred design work của spec-M01 §10.2).
import type { LanguageCode } from '../../shared/contracts/languagePreference';
import { messagesFor } from './i18n';

/** 1 MB = 1 048 576 byte (spec-M03 §5.3). */
const BYTES_PER_MB = 1_048_576;

/**
 * Câu dung lượng ước tính của dialog quyết định offline: MB làm tròn lên một chữ số thập phân, tối thiểu 0.1;
 * vắng → câu "chưa có thông tin" (không bao giờ chặn Tải, BR-M01-016).
 */
export function formatEstimatedSize(bytes: number | undefined, language: LanguageCode): string {
  const messages = messagesFor(language).routeDetail;
  const n = formatSizeMb(bytes, language);
  return n === undefined ? messages.sizeUnavailable : messages.estimatedSize({ n });
}

/** Số MB của dung lượng ước tính (làm tròn lên 0,1 MB), dùng chung cho câu ước tính và nút tải (2026-11-29). */
export function formatSizeMb(bytes: number | undefined, language: LanguageCode): string | undefined {
  if (bytes === undefined) return undefined;
  const megabytes = Math.max(0.1, Math.ceil((bytes * 10) / BYTES_PER_MB) / 10);
  return new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(megabytes);
}

/** Thời điểm lưu chữ cốt lõi (`routeEssentials.capturedAt`) theo múi giờ của thiết bị. */
export function formatCapturedAt(iso: string, language: LanguageCode): string {
  return new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
}

/** Quãng đường theo định dạng số của ngôn ngữ (tối đa một chữ số thập phân như contract): `2,4` / `2.4`. */
/** Thời lượng gọn trên thẻ tuyến (CHG-CARD-2026-11-30-01): 105 → "1h45'", 180 → "3h", 45 → "45'"; EN dùng "m" cho phút. */
export function formatDurationShort(durationMin: number, language: LanguageCode): string {
  const hours = Math.floor(durationMin / 60);
  const minutes = durationMin % 60;
  const minuteMark = language === 'vi' ? "'" : 'm';
  if (hours === 0) return `${minutes}${minuteMark}`;
  return minutes === 0 ? `${hours}h` : `${hours}h${minutes}${minuteMark}`;
}

export function formatDistanceKm(distanceKm: number, language: LanguageCode): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(distanceKm);
}
