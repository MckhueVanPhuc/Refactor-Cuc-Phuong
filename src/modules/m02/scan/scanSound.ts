// Âm thanh cho kết quả quét trong app (spec-M02 BR-M02-028; CHG-AUDIO-2026-12-07-02). Mở được nội dung hoặc ghi được
// lượt ghé → "ting", lượt ghé mới thì cao dần theo tiến độ (v3.9, CHG-UX-2026-12-26-01); mã không hợp lệ → "bụp"; kết quả khác (tạm đóng, cần mạng) không có tiếng. Thông báo trên màn giữ nguyên.
import { playSound, playVisitChime } from '../../../shared/music/index';
import type { ScanResult } from './processScan';

export function playScanSound(result: Pick<ScanResult, 'display' | 'visitCreated' | 'progress'>): void {
  const kind = result.display.kind;
  if (result.visitCreated && result.progress) playVisitChime(result.progress.k, result.progress.n);
  else if (kind === 'LIVE' || kind === 'PACKAGE' || result.visitCreated) playSound('success');
  else if (kind === 'INVALID') playSound('error');
}
