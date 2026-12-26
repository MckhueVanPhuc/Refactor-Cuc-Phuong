// Xử lý một lần quét (tasks T043; scan-resolution-contract §1–§3; research R-08), dùng chung cho trình quét trong app
// và trang `/q/…`. Lượt ghé được commit TRƯỚC khi trả kết quả để điều hướng sang nội dung; lỗi hiển thị về sau không gỡ
// nó (SC-M02-004). Kết quả chỉ sống trong router state, không lưu (data-model §6).
import { checkpointOfMapQr, recordMapFreeScan, recordMapLastScan, recordMapTripScan, requestMapReplay } from '../../../shared/map/index';
import { lookupClient, type LookupClient } from '../api/lookupClient';
import { autoEndForgottenSession } from '../session/autoEnd';
import { getRunningSession, getSessionVisits } from '../storage/readers';
import { recordVisit } from '../storage/recordVisit';
import type { CheckpointVisitRow } from '../storage/rows';
import { parseQrLink } from './parseQrLink';
import { resolveScan, type ScanDisplay, type ScanLookup, type ScanResolution } from './resolveScan';

export type ScanOrigin = 'scanner' | 'link';

export type ScanResult = {
  qrIdentifier: string;
  display: ScanDisplay;
  freeVisitor: boolean;
  /** Phiên của lần quét (để xem nội dung gói của đúng tuyến/version) */
  session: { sessionId: string; routeId: string; contentVersion: number } | null;
  /** Lượt ghé của checkpoint (mới ghi hoặc đã có); `null` khi lần quét không ghi */
  visit: CheckpointVisitRow | null;
  visitCreated: boolean;
  /** Lượt ghé điểm cuối (sequence lớn nhất) vừa được tạo lần đầu → hỏi kết thúc chuyến một lần (BR-M02-021, US5) */
  finalPromptNeeded: boolean;
  /** Tiến độ ngay sau lượt ghé vừa tạo, cho tiếng "ting" (BR-M02-028 v3.9); không có khi lần quét không tạo lượt ghé */
  progress?: { k: number; n: number };
};

export type ScanDeps = { lookup?: LookupClient; now?: () => Date };

/**
 * Báo lần quét cho Park Map (spec-Map US-MAP-03.2, 03.4). Chỉ là dấu hiệu UI cục bộ, không phải lượt ghé: điểm ngoài tuyến
 * và khách tự do vẫn không ghi gì vào 3 store M02 (BR-M02-008, 012). Quét lại điểm đã ghi nhận → chạy lại sóng (OD-MAP-21).
 * Mọi lần quét nhận ra điểm đều thành "điểm quét gần nhất" (OD-MAP-23).
 */
function markOnParkMap(qrIdentifier: string, resolution: ScanResolution, sessionId: string | null, visitCreated: boolean): void {
  const { display, recordVisitFor } = resolution;
  if (recordVisitFor) {
    recordMapLastScan(recordVisitFor);
    // Lượt ghé mới: bản đồ tự thấy qua CheckpointVisit
    if (!visitCreated) requestMapReplay(recordVisitFor);
    return;
  }
  // Mất mạng: nhận ra điểm của mã ngoài tuyến từ bảng mã đã lưu (OD-MAP-22)
  const checkpointId =
    display.kind === 'LIVE' ? display.content.checkpointId : display.kind === 'CONNECTION_NEEDED' ? checkpointOfMapQr(qrIdentifier) : null;
  if (!checkpointId) return;
  recordMapLastScan(checkpointId);
  const firstTime = sessionId ? recordMapTripScan(sessionId, checkpointId) : recordMapFreeScan(checkpointId);
  if (!firstTime) requestMapReplay(checkpointId);
}

/** Một lần quét đã có `qrIdentifier` (đã qua parseQrLink với trình quét, hoặc tham số path của `/q/…`). */
export async function processScan(qrIdentifier: string, origin: ScanOrigin, deps: ScanDeps = {}): Promise<ScanResult> {
  const lookup = deps.lookup ?? lookupClient;
  const now = deps.now ?? (() => new Date());
  // Mã mở từ camera điện thoại: tự đóng phiên quá 24 giờ trước (research R-09; BR-M02-022)
  if (origin === 'link') await autoEndForgottenSession(now());

  // Đọc lại phiên từ Dexie: tab khác có thể vừa đổi phiên (BR-M02-002)
  const session = await getRunningSession();
  const outcome: ScanLookup = await lookup.lookup(qrIdentifier, session?.routeId);
  const resolution = resolveScan({ journey: session?.journeyCheckpoints ?? null, qrIdentifier, lookup: outcome });

  let visit: CheckpointVisitRow | null = null;
  let visitCreated = false;
  if (session && resolution.recordVisitFor) {
    const recorded = await recordVisit(session.sessionId, resolution.recordVisitFor, qrIdentifier, now());
    visit = recorded.visit;
    visitCreated = recorded.created;
  }
  const progress =
    session && visitCreated
      ? { k: (await getSessionVisits(session.sessionId)).length, n: session.journeyCheckpoints.length }
      : undefined;
  markOnParkMap(qrIdentifier, resolution, session?.sessionId ?? null, visitCreated);
  const lastSequence = Math.max(...(session?.journeyCheckpoints.map((c) => c.sequence) ?? []));
  const finalCheckpoint = session?.journeyCheckpoints.find((c) => c.sequence === lastSequence);

  return {
    qrIdentifier,
    display: resolution.display,
    freeVisitor: resolution.freeVisitor,
    session: session ? { sessionId: session.sessionId, routeId: session.routeId, contentVersion: session.contentVersion } : null,
    visit,
    visitCreated,
    finalPromptNeeded: visitCreated && visit?.checkpointId === finalCheckpoint?.checkpointId,
    ...(progress && { progress }),
  };
}

/** Chuỗi trình quét đọc được: link sai → mã không hợp lệ, không gọi mạng (R-INVALID-LINK; FR-M02-026). */
export async function processScannedText(text: string, deps: ScanDeps = {}): Promise<ScanResult> {
  const link = parseQrLink(text);
  if (link.ok) return processScan(link.qrIdentifier, 'scanner', deps);
  const session = await getRunningSession();
  const resolution = resolveScan({ journey: session?.journeyCheckpoints ?? null, qrIdentifier: '', lookup: { kind: 'INVALID_LINK' } });
  return {
    qrIdentifier: '',
    display: resolution.display,
    freeVisitor: resolution.freeVisitor,
    session: null,
    visit: null,
    visitCreated: false,
    finalPromptNeeded: false,
  };
}
