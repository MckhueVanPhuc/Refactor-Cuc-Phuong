// Host của Park Map, gắn một lần trong App.tsx ngang hàng MascotHost (specs/015-park-map tasks T024, T025; research R-04).
// Đọc đường dẫn, ngôn ngữ và tín hiệu ẩn; bong bóng ẩn ở /admin, /scan và khi có hộp thoại, camera quét, INTRO của Mila
// hay màn chọn ngôn ngữ (FR-MAP-001). Độc lập với công tắc VITE_FEATURE_MASCOT.
import { useState } from 'react';
import { resolveDisplayLanguage, useLanguagePreference } from '../../modules/m01/index';
import { isMapRouteAllowed, useMapHidden } from '../../shared/map/index';
import { mapMessages } from './i18n';
import { MapBoundary } from './MapBoundary';
import { MapBubble } from './MapBubble';

export function ParkMapHost({ pathname }: { pathname: string }) {
  const stored = useLanguagePreference();
  const language = resolveDisplayLanguage(stored, typeof navigator === 'undefined' ? undefined : navigator.language);
  const hidden = useMapHidden();
  const [open, setOpen] = useState(false);
  const messages = mapMessages(language);

  if (!isMapRouteAllowed(pathname)) return null;

  return (
    <MapBoundary>
      {!open && !hidden && <MapBubble label={messages.openMap} badge={false} onOpen={() => setOpen(true)} />}
    </MapBoundary>
  );
}
