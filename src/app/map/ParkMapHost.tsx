// Host của Park Map, gắn một lần trong App.tsx ngang hàng MascotHost (specs/015-park-map tasks T024, T025, T034;
// research R-04, R-10). Đọc đường dẫn, ngôn ngữ và tín hiệu ẩn; bong bóng ẩn ở /admin, /scan và khi có hộp thoại,
// camera quét, INTRO của Mila hay màn chọn ngôn ngữ (FR-MAP-001). Màn bản đồ nạp lazy khi mở, nút Back đóng nó và màn
// bên dưới giữ nguyên. Độc lập với công tắc VITE_FEATURE_MASCOT.
import { Suspense, useState } from 'react';
import { resolveDisplayLanguage, useLanguagePreference } from '../../modules/m01/index';
import { isMapRouteAllowed, useMapHidden } from '../../shared/map/index';
import { mapMessages } from './i18n';
import { LazyMapOverlay } from './loadMapOverlay';
import { MapBoundary } from './MapBoundary';
import { MapBubble } from './MapBubble';
import { useBackCloses } from './useBackCloses';

export function ParkMapHost({ pathname }: { pathname: string }) {
  const stored = useLanguagePreference();
  const language = resolveDisplayLanguage(stored, typeof navigator === 'undefined' ? undefined : navigator.language);
  const hidden = useMapHidden();
  const allowed = isMapRouteAllowed(pathname);
  const [open, setOpen] = useState(false);
  // Đóng bản đồ thì trả focus về bong bóng (WCAG 2.4.3)
  const [returnFocus, setReturnFocus] = useState(false);
  const messages = mapMessages(language);

  const close = () => {
    setOpen(false);
    setReturnFocus(true);
  };
  useBackCloses(open && allowed, close);

  if (!allowed) return null;

  return (
    <MapBoundary>
      {open ? (
        <Suspense fallback={null}>
          <LazyMapOverlay language={language} onClose={close} />
        </Suspense>
      ) : (
        !hidden && (
          <MapBubble
            label={messages.openMap}
            badge={false}
            autoFocus={returnFocus}
            onOpen={() => {
              setReturnFocus(false);
              setOpen(true);
            }}
          />
        )
      )}
    </MapBoundary>
  );
}
