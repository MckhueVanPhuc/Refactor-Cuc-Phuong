// Layout chung của bốn màn M02 (tasks T025; design-system §5 "M02 — Field Experience"; mockup SCR-M02-001, -004).
// Hai bề mặt: `scanner` tối cho phiên và scanner (SCR-M02-001), `reader` sáng cho văn bản dài (SCR-M02-002…004).
// Header có tiêu đề màn và nút VI/EN của M01 (M01 là writer duy nhất của LanguagePreference); dưới header là vùng
// thông báo một lần mà màn đặt vào bằng <FieldNotice>.
import { createContext, useContext, useEffect, useState, ViewTransition, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
// Logo WebP đúng cỡ thanh app (CHG-PERF-2026-12-08-01)
import logoUrl from '../../../../assets/icons/logo-emblem-header.webp';
import { emitMascotEvent } from '../../../shared/mascot/index';
import { TintIcon } from '../../../shared/ui/Icon';
import { useAutoHideHeader } from '../../../shared/ui/useAutoHideHeader';
import { useM02DisplayLanguage, useM02Messages } from '../i18n/useM02Messages';
import { LanguageControl } from '../m01Port';
import { useAutoEndNotice } from '../session/autoEnd';
import styles from './FieldLayout.module.css';

/**
 * `article`: reader cho nội dung một mã QR (SCR-M02-002, -004), nền xanh xô thơm dưới ảnh đầu trang.
 * `finish`: màn kết quả chuyến (SCR-M02-003), ảnh rừng Cúc Phương phủ cả màn, thẻ sáng nổi trên ảnh.
 */
export type FieldSurface = 'scanner' | 'reader' | 'article' | 'finish';

const SURFACE_CLASS: Record<FieldSurface, string | undefined> = {
  scanner: styles.scanner,
  reader: styles.reader,
  article: `${styles.reader} ${styles.article}`,
  finish: `${styles.reader} ${styles.finish}`,
};

/** Bề mặt có thanh app deep mang logo vườn, như thanh app M01 */
const BRANDED: ReadonlySet<FieldSurface> = new Set(['article', 'finish']);

const NoticeSlotContext = createContext<HTMLElement | null>(null);

/** Đặt thông báo (tạm đóng, mã không hợp lệ, tự kết thúc chuyến…) vào vùng chung dưới header. */
export function FieldNotice({ children }: { children: ReactNode }) {
  const slot = useContext(NoticeSlotContext);
  return slot ? createPortal(children, slot) : null;
}

export function FieldLayout({ surface, title, children }: { surface: FieldSurface; title?: string; children?: ReactNode }) {
  const language = useM02DisplayLanguage();
  const messages = useM02Messages();
  // Chuyến trước vừa tự kết thúc (BR-M02-022): thông báo một lần trên màn M02 đang mở
  const autoEnded = useAutoEndNotice();
  const [noticeSlot, setNoticeSlot] = useState<HTMLElement | null>(null);
  const header = useAutoHideHeader(surface);

  // Mila im lặng khi có thông báo tự kết thúc chuyến trước (MAS-B-035; specs/005 T030). Chỉ phát tín hiệu.
  useEffect(() => {
    if (!autoEnded) return undefined;
    emitMascotEvent({ type: 'm02.notice.autoEndShown' });
    return () => emitMascotEvent({ type: 'm02.notice.autoEndHidden' });
  }, [autoEnded]);

  // Trình đọc màn hình đọc đúng ngôn ngữ đang hiển thị
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <div className={`${styles.shell} ${SURFACE_CLASS[surface] ?? ''}`} data-surface={surface}>
      <header
        className={styles.appBar}
        data-hidden={header.hidden ? 'true' : undefined}
        data-scrolled={header.scrolled ? 'true' : undefined}
      >
        <div className={styles.brand}>
          {/* H3 (article) & H4 (finish): khung logo trắng + vạch kẻ + tên ứng dụng đồng bộ M01 */}
          {BRANDED.has(surface) ? (
            <>
              <span className={styles.logoBadge}>
                <img className={styles.logo} src={logoUrl} alt="" width={140} height={120} />
              </span>
              <span className={styles.divider} aria-hidden="true" />
              <span className={styles.brandStack}>
                <span className={styles.brandName}>
                  Cúc Phương Quest
                  <TintIcon name="header-twin-leaf" className={styles.brandLeaf} />
                </span>
                {title && <h1 className={styles.subTitle}>{title}</h1>}
              </span>
            </>
          ) : (
            title && (
              <h1 className={styles.title}>
                {surface === 'scanner' && <TintIcon name="header-twin-leaf" className={styles.scannerLeaf} />}
                {title}
              </h1>
            )
          )}
        </div>
        {/* Công tắc "Chuyển động" của Mila (spec-Mascot BR-MAS-21; chỉ có khi Mila bật) */}
        <LanguageControl tone={surface === 'reader' || surface === 'article' ? 'onLight' : 'onDark'} />
      </header>
      <div className={styles.notices} role="status" ref={setNoticeSlot}>
        {autoEnded && (
          <p className={styles.autoEnded} data-auto-ended={autoEnded}>
            {autoEnded === 'HOAN_TAT' ? messages.notice.autoEndedCompleted : messages.notice.autoEndedAbandoned}
          </p>
        )}
      </div>
      <main className={styles.main} id="m02-main" tabIndex={-1}>
        <NoticeSlotContext.Provider value={noticeSlot}>
          {/* Chuyển cảnh khi đổi màn (specs/006 R-01, R-07): trình duyệt không hỗ trợ thì đổi tức thì */}
          <ViewTransition default="page">{children}</ViewTransition>
        </NoticeSlotContext.Provider>
      </main>
    </div>
  );
}
