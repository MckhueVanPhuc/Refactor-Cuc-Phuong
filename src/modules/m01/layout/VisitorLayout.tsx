// Layout chung của bốn màn M01 (tasks T033; design-system §5.1): thanh app có logo về danh mục và LanguageControl (US1),
// vùng thông báo nguồn, và thanh tab dưới Tuyến · Quét QR · Cài đặt (2026-11-21, đổi tên 2026-11-29; /offline vào được cả khi không có
// nguồn, research R-13).
import { createContext, useContext, useEffect, useState, ViewTransition, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, Outlet, useLocation, useMatch } from 'react-router';
// Logo WebP đúng cỡ thanh app (CHG-PERF-2026-12-08-01)
import logoUrl from '../../../../assets/icons/logo-emblem-header.webp';
import { PATHS } from '../../../app/paths';
import { TintIcon } from '../../../shared/ui/Icon';
import { useAutoHideHeader } from '../../../shared/ui/useAutoHideHeader';
import { useM01Messages } from '../i18n/useM01Messages';
import { LanguageControl } from '../language/LanguageControl';
import { useDisplayLanguage } from '../language/useLanguagePreference';
import { RecommendationCriteriaProvider } from '../recommendation/criteriaContext';
import { TabBar } from './TabBar';
import styles from './VisitorLayout.module.css';

const NoticeSlotContext = createContext<HTMLElement | null>(null);

/** Màn đặt thông báo trạng thái nguồn (dữ liệu cũ, không đọc được nguồn…) vào vùng chung dưới thanh app. */
export function SourceNotice({ children }: { children: ReactNode }) {
  const slot = useContext(NoticeSlotContext);
  return slot ? createPortal(children, slot) : null;
}

export function VisitorLayout() {
  const messages = useM01Messages();
  const language = useDisplayLanguage();
  const { pathname } = useLocation();
  const header = useAutoHideHeader(pathname);
  const [noticeSlot, setNoticeSlot] = useState<HTMLElement | null>(null);
  // Chi tiết tuyến và Gợi ý tuyến đặt trên ảnh rừng: thanh app trong suốt, nội dung là lớp kính tối (mockup Route
  // details, Recommendation); mỗi màn một ảnh
  const onDetail = useMatch('/routes/:routeId') !== null;
  // Form và trang kết quả gợi ý dùng chung ảnh nền
  const onRecommend = useMatch({ path: PATHS.recommend, end: false }) !== null;
  const immersive = onDetail || onRecommend;
  const shellClass = [styles.shell, immersive && styles.immersive, onRecommend && styles.recommendPhoto]
    .filter(Boolean)
    .join(' ');

  // Trình đọc màn hình đọc đúng ngôn ngữ đang hiển thị
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <div className={shellClass} data-surface={immersive ? 'forest' : 'paper'}>
      <header
        className={styles.appBar}
        data-hidden={header.hidden ? 'true' : undefined}
        data-scrolled={header.scrolled ? 'true' : undefined}
      >
        <Link className={styles.brand} to={PATHS.catalog}>
          <span className={styles.logoBadge}>
            <img className={styles.logo} src={logoUrl} alt={messages.nav.catalog} width={140} height={120} />
          </span>
          <span className={styles.divider} aria-hidden="true" />
          {/* Tên sản phẩm là tên riêng, giống nhau ở VI và EN (như thanh app M03). Dấu cách để tên truy cập của
              liên kết là "Danh mục tuyến Cúc Phương Quest" */}{' '}
          <span className={styles.brandName}>
            Cúc Phương Quest
            <TintIcon name="header-twin-leaf" className={styles.brandLeaf} />
          </span>
        </Link>
        {/* Công tắc "Chuyển động" của Mila (spec-Mascot BR-MAS-21; chỉ có khi Mila bật) */}
        <LanguageControl tone={immersive ? 'onDark' : 'onLight'} />
      </header>
      <div className={styles.notices} role="status" ref={setNoticeSlot} />
      <main className={styles.main} id="m01-main" tabIndex={-1}>
        <NoticeSlotContext.Provider value={noticeSlot}>
          <RecommendationCriteriaProvider>
            {/* Chuyển cảnh khi đổi màn (specs/006 R-01, R-07; spike T002): trình duyệt không hỗ trợ thì đổi tức thì */}
            <ViewTransition default="page">
              <Outlet />
            </ViewTransition>
          </RecommendationCriteriaProvider>
        </NoticeSlotContext.Provider>
      </main>
      <TabBar />
    </div>
  );
}
