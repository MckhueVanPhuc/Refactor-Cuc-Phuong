// Hộp thoại mềm có Mila hỏi bật vị trí lần đầu mở bản đồ (spec-Map US-MAP-04.1, OD-MAP-26, MSG-MAP-018…020).
// Dùng chung cho cả quét trong app và quét tự do `/q/...`. Khi công tắc VITE_FEATURE_MASCOT tắt, giữ hộp thoại chữ gọn
// không hiện ảnh Mila. Nút "Bật vị trí" gọi callback đồng bộ ngay trong click handler để hợp lệ user gesture trên iOS Safari.
import { useId } from 'react';
import milaMapUrl from '../../../assets/mascot/web/ma-02-map-240.webp';
import type { MapMessages } from './i18n';
import styles from './MapOverlay.module.css';

type Props = {
  messages: MapMessages;
  onAccept: () => void;
  onDecline: () => void;
};

export function MapGpsPrompt({ messages, onAccept, onDecline }: Props) {
  const titleId = useId();
  const showMila = import.meta.env.VITE_FEATURE_MASCOT !== 'off';

  return (
    <div className={styles.promptBackdrop} data-gps-prompt>
      <div className={styles.promptCard} role="alertdialog" aria-modal="false" aria-labelledby={titleId}>
        {showMila && <img src={milaMapUrl} alt="" aria-hidden="true" className={styles.promptMila} />}
        <h3 id={titleId} className={styles.promptTitle}>
          {messages.promptTitle}
        </h3>
        <p className={styles.promptBody}>{messages.promptBody}</p>
        <div className={styles.promptActions}>
          <button type="button" className={styles.promptPrimary} onClick={onAccept}>
            {messages.promptAccept}
          </button>
          <button type="button" className={styles.promptSecondary} onClick={onDecline}>
            {messages.promptLater}
          </button>
        </div>
      </div>
    </div>
  );
}
