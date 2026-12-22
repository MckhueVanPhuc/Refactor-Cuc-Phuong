// Khung màn bản đồ hiện ngay khi chạm mở, trong lúc chunk `map` (maplibre-gl ~300 kB gzip) còn đang nạp/parse
// (specs/015-park-map T034): du khách thấy phản hồi tức thì thay vì bong bóng biến mất mà chưa có gì. Nằm trong chunk
// host (nhẹ), dùng đúng thanh tiêu đề và nút Đóng của MapOverlay (MSG-MAP-002, MSG-MAP-003).
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TintIcon } from '../../shared/ui/Icon';
import type { MapMessages } from './i18n';
import styles from './MapOverlayShell.module.css';

export function MapOverlayShell({ messages, onClose }: { messages: MapMessages; onClose: () => void }) {
  const titleId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => closeButton.current?.focus(), []);
  return createPortal(
    <div className={styles.shell} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-busy="true">
      <header className={styles.bar}>
        <div className={styles.titleRow}>
          <TintIcon name="header-twin-leaf" className={styles.titleLeaf} />
          <h2 id={titleId} className={styles.title}>
            {messages.title}
          </h2>
        </div>
        <button ref={closeButton} type="button" className={styles.close} aria-label={messages.closeMap} onClick={onClose}>
          <TintIcon name="close" className={styles.closeIcon} />
        </button>
      </header>
    </div>,
    document.body,
  );
}
