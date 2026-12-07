// Âm thanh cho kết quả quét trong app (spec-M02 BR-M02-028; CHG-AUDIO-2026-12-07-02). Mở được nội dung hoặc ghi được
// lượt ghé → "ting"; mã không hợp lệ → "bụp"; kết quả khác (tạm đóng, cần mạng) không có tiếng. Thông báo trên màn giữ nguyên.
import { playSound } from '../../../shared/music/index';
import type { ScanResult } from './processScan';

export function playScanSound(result: Pick<ScanResult, 'display' | 'visitCreated'>): void {
  const kind = result.display.kind;
  if (kind === 'LIVE' || kind === 'PACKAGE' || result.visitCreated) playSound('success');
  else if (kind === 'INVALID') playSound('error');
}
