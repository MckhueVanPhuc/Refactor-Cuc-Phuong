// Host của Park Map, nạp lazy một lần trong App.tsx ngang hàng MascotHost (specs/015-park-map tasks T024, T025, T034,
// T037; research R-04, R-08, R-10). Đọc đường dẫn, ngôn ngữ và tín hiệu ẩn; bong bóng ẩn ở /admin, /scan và khi có hộp
// thoại, camera quét, INTRO của Mila hay màn chọn ngôn ngữ (FR-MAP-001). Đọc phiên M02 đang chạy và lượt ghé, CHỈ ĐỌC
// (BR-MAP-01), khớp theo checkpointId (BR-MAP-03): điểm mới có lượt ghé lần đầu bật chấm báo trên bong bóng và chạy
// sóng một lần khi mở bản đồ (BR-MAP-04); quét lại thì chạy lại sóng, không chấm báo (OD-MAP-21). Màn bản đồ nạp lazy khi mở, nút Back đóng nó, màn bên dưới giữ nguyên.
// Độc lập với công tắc VITE_FEATURE_MASCOT.
import { Suspense, useEffect, useMemo, useState } from 'react';
import { resolveDisplayLanguage, useLanguagePreference } from '../../modules/m01/index';
import { useRunningSession, useSessionVisits } from '../../modules/m02/storage/readers';
import {
  FREE_SCAN_SCOPE,
  isMapRouteAllowed,
  MAPPED_CHECKPOINTS,
  markPointsSeen,
  matchVisitedPointIds,
  takeMapReplays,
  unseenPointIds,
  useFreeMapScans,
  useMapLastScan,
  useMapHidden,
  useTripMapScans,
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
/** Có chuyến đang chạy: chờ trang ổn định rồi mới tải sẵn ảnh điểm dừng cho lúc mất sóng. */
const WARM_UP_DELAY_MS = 10_000;

const useMatched = (key: string) => useMemo(() => matchVisitedPointIds(key ? key.split('\n') : NONE), [key]);

/**
 * Điểm sáng trên bản đồ = điểm khách đã quét tự do (OD-MAP-18) + lượt ghé của phiên đang chạy + điểm ngoài tuyến quét
 * trong phiên đó (OD-MAP-22). Chấm báo và sóng lần đầu tính theo phạm vi hiện hành: có phiên thì chỉ các điểm quét trong
 * phiên, nên điểm quét tự do trước đó đã sáng sẵn mà không bật chấm báo lúc bắt đầu chuyến.
 */
function useVisitedPoints() {
  const running = useRunningSession();
  const sessionId = running.status === 'ready' ? running.value?.sessionId : undefined;
  const visits = useSessionVisits(sessionId);
  const freeScans = useFreeMapScans();
  const tripScans = useTripMapScans(sessionId);
  const sessionIds = sessionId && visits.status === 'ready' ? visits.value.map((visit) => visit.checkpointId) : NONE;
  const scanned = useMatched((sessionId ? [...sessionIds, ...tripScans] : freeScans).join('\n'));
  const all = useMatched([...sessionIds, ...tripScans, ...freeScans].join('\n'));
  useEffect(() => warnUnknownCheckpoints(all.unknown), [all]);
  const scopeId = sessionId ?? (freeScans.length > 0 ? FREE_SCAN_SCOPE : undefined);
  return { sessionId, scopeId, scanned: scanned.visited, visited: all.visited, freeScans };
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
  const latestId = useMapLastScan();

  const { sessionId, scopeId, scanned, visited, freeScans } = useVisitedPoints();
  // Đổi sau mỗi lần đánh dấu đã xem để tính lại điểm chưa xem (tập đã xem nằm ngoài React)
  const [seenVersion, setSeenVersion] = useState(0);
  const unseen = useMemo(
    () => (scopeId ? unseenPointIds(scopeId, scanned.filter((id) => MAPPED_IDS.has(id))) : NONE),
    // seenVersion không dùng trong thân hàm: chỉ báo tập đã xem vừa đổi
    [scopeId, scanned, seenVersion],
  );
  // Điểm chạy sóng của lần mở này: chốt lúc mở, rồi đánh dấu đã xem để lần mở sau không chạy lại
  const [pulseIds, setPulseIds] = useState<readonly string[]>(NONE);

  const openMap = () => {
    const replays = takeMapReplays().filter((id) => visited.includes(id));
    setPulseIds([...new Set([...unseen, ...replays])]);
    if (scopeId && unseen.length > 0) {
      markPointsSeen(scopeId, unseen);
      setSeenVersion((version) => version + 1);
    }
    // Mở bản đồ trong chuyến cũng là đã xem các điểm quét tự do: kết thúc chuyến không bật lại chấm báo cho chúng
    if (sessionId && freeScans.length > 0) markPointsSeen(FREE_SCAN_SCOPE, freeScans);
    setReturnFocus(false);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setReturnFocus(true);
  };
  useBackCloses(open && allowed, close);

  // Khách có chuyến sắp vào rừng: tải sẵn ảnh điểm dừng và bảng mã QR để bản đồ đủ ảnh khi mất sóng (OD-MAP-20)
  useEffect(() => {
    if (!sessionId || !allowed) return undefined;
    const timer = window.setTimeout(() => {
      void import('./checkpointPhotos').then((photos) => photos.warmUpCheckpointPhotos()).catch(() => undefined);
    }, WARM_UP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [sessionId, allowed]);

  if (!allowed) return null;

  return (
    <MapBoundary>
      {open ? (
        <Suspense fallback={<MapOverlayShell messages={messages} onClose={close} />}>
          <LazyMapOverlay language={language} onClose={close} visitedIds={visited} pulseIds={pulseIds} latestId={latestId} />
        </Suspense>
      ) : (
        !hidden && <MapBubble label={messages.openMap} badge={unseen.length > 0} autoFocus={returnFocus} onOpen={openMap} />
      )}
    </MapBoundary>
  );
}
