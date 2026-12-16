// Host của Park Map, nạp lazy một lần trong App.tsx ngang hàng MascotHost (specs/015-park-map tasks T024, T025, T034,
// T037; research R-04, R-08, R-10). Đọc đường dẫn, ngôn ngữ và tín hiệu ẩn; bong bóng ẩn ở /admin, /scan và khi có hộp
// thoại, camera quét, INTRO của Mila hay màn chọn ngôn ngữ (FR-MAP-001). Đọc phiên M02 đang chạy và lượt ghé, CHỈ ĐỌC
// (BR-MAP-01), khớp theo checkpointId (BR-MAP-03): điểm mới có lượt ghé lần đầu bật chấm báo trên bong bóng và chạy
// sóng một lần khi mở bản đồ (BR-MAP-04). Màn bản đồ nạp lazy khi mở, nút Back đóng nó, màn bên dưới giữ nguyên.
// Độc lập với công tắc VITE_FEATURE_MASCOT.
import { Suspense, useEffect, useMemo, useState } from 'react';
import { resolveDisplayLanguage, useLanguagePreference } from '../../modules/m01/index';
import { useRunningSession, useSessionVisits } from '../../modules/m02/storage/readers';
import {
  isMapRouteAllowed,
  MAPPED_CHECKPOINTS,
  markPointsSeen,
  matchVisitedPointIds,
  unseenPointIds,
  useFreeMapScans,
  useMapHidden,
  warnUnknownCheckpoints,
} from '../../shared/map/index';
import { mapMessages } from './i18n';
import { LazyMapOverlay } from './loadMapOverlay';
import { MapBoundary } from './MapBoundary';
import { MapBubble } from './MapBubble';
import { MapOverlayShell } from './MapOverlayShell';
import { useBackCloses } from './useBackCloses';

const MAPPED_IDS: ReadonlySet<string> = new Set(MAPPED_CHECKPOINTS.map((point) => point.checkpointId));
const NONE: readonly string[] = [];

const FREE_SCOPE = 'free';

/**
 * Lượt ghé để hiển thị trên bản đồ: ưu tiên phiên M02 đang chạy; nếu không có phiên (khách tự do), dùng kho UI cục bộ
 * của các lần quét QR tự do hợp lệ (OD-MAP-18).
 */
function useVisitedPoints() {
  const running = useRunningSession();
  const sessionId = running.status === 'ready' ? running.value?.sessionId : undefined;
  const visits = useSessionVisits(sessionId);
  const freeScans = useFreeMapScans();
  const rawIds = sessionId
    ? visits.status === 'ready'
      ? visits.value.map((visit) => visit.checkpointId)
      : NONE
    : freeScans;
  const key = rawIds.join('\n');
  const match = useMemo(() => matchVisitedPointIds(key ? key.split('\n') : NONE), [key]);
  useEffect(() => warnUnknownCheckpoints(match.unknown), [match]);
  const scopeId = sessionId ?? (freeScans.length > 0 ? FREE_SCOPE : undefined);
  return { scopeId, visited: match.visited };
}

export function ParkMapHost({ pathname }: { pathname: string }) {
  const stored = useLanguagePreference();
  const language = resolveDisplayLanguage(stored, typeof navigator === 'undefined' ? undefined : navigator.language);
  const hidden = useMapHidden();
  const allowed = isMapRouteAllowed(pathname);
  const [open, setOpen] = useState(false);
  // Đóng bản đồ thì trả focus về bong bóng (WCAG 2.4.3)
  const [returnFocus, setReturnFocus] = useState(false);
  const messages = mapMessages(language);

  const { scopeId, visited } = useVisitedPoints();
  // Đổi sau mỗi lần đánh dấu đã xem để tính lại điểm chưa xem (tập đã xem nằm ngoài React)
  const [seenVersion, setSeenVersion] = useState(0);
  const unseen = useMemo(
    () => (scopeId ? unseenPointIds(scopeId, visited.filter((id) => MAPPED_IDS.has(id))) : NONE),
    // seenVersion không dùng trong thân hàm: chỉ báo tập đã xem vừa đổi
    [scopeId, visited, seenVersion],
  );
  // Điểm chạy sóng của lần mở này: chốt lúc mở, rồi đánh dấu đã xem để lần mở sau không chạy lại
  const [pulseIds, setPulseIds] = useState<readonly string[]>(NONE);

  const openMap = () => {
    setPulseIds(unseen);
    if (scopeId && unseen.length > 0) {
      markPointsSeen(scopeId, unseen);
      setSeenVersion((version) => version + 1);
    }
    setReturnFocus(false);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setReturnFocus(true);
  };
  useBackCloses(open && allowed, close);

  if (!allowed) return null;

  return (
    <MapBoundary>
      {open ? (
        <Suspense fallback={<MapOverlayShell messages={messages} onClose={close} />}>
          <LazyMapOverlay language={language} onClose={close} visitedIds={visited} pulseIds={pulseIds} />
        </Suspense>
      ) : (
        !hidden && <MapBubble label={messages.openMap} badge={unseen.length > 0} autoFocus={returnFocus} onOpen={openMap} />
      )}
    </MapBoundary>
  );
}
