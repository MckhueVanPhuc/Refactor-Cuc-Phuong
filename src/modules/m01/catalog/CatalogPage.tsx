// SCR-M01-001 Danh mục tuyến (FR-M01-002; US-M01-02; visitor-ui-flow §2). Trạng thái theo screen spec §4:
// Loading, Has routes, Empty, Stale/offline, Source unavailable, Image failed. "Route removed" (US5) là hệ quả của
// việc lọc lại sau mỗi lần đọc thành công.
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router';
import { PATHS } from '../../../app/paths';
import { emitMascotEvent, MascotFigure, MascotSlot } from '../../../shared/mascot/index';
import { buttonFx } from '../../../shared/motion/index';
import { playSound } from '../../../shared/music/index';
import { TintIcon } from '../../../shared/ui/Icon';
import { useM01Services } from '../api/services';
import { useM01Messages } from '../i18n/useM01Messages';
import { useDisplayLanguage } from '../language/useLanguagePreference';
import { SourceNotice } from '../layout/VisitorLayout';
import { useSignedUrls } from '../media/useSignedUrls';
import { CornerScenery, ForestGround, HillBackdrop } from '../layout/ForestScenery';
import { ForestCritters } from '../layout/ForestCritters';
import styles from './CatalogPage.module.css';
import { useCatalog } from './catalogStore';
import { CatalogSearch } from './CatalogSearch';
import { searchRoutes, setCatalogQuery, useCatalogQuery } from './routeSearch';
import { RouteCard } from './RouteCard';
import { selectableRoutes } from './selectableRoutes';

const LOADING_PLACEHOLDERS = 3;
/** Danh mục còn tải sau chừng này → Mila nói câu chờ (Behavior Matrix MAS-B-005; contract `slow`) */
const SLOW_MS = 600;

export function CatalogPage() {
  const { source, media } = useM01Services();
  const messages = useM01Messages();
  const language = useDisplayLanguage();
  const catalog = useCatalog(source);

  const routes = catalog.status === 'ready' ? selectableRoutes(catalog.routes, language) : [];
  const thumbnails = useSignedUrls(
    media,
    routes.map((route) => route.thumbnail.sourceRef),
  );
  const busy = catalog.status === 'idle' || catalog.status === 'loading' || ('refreshing' in catalog && catalog.refreshing);
  const markInteracted = useCatalogMascotSignals(catalog.status, routes.length, catalog.status === 'ready' && catalog.stale);
  // Tìm tuyến (FR-M01-015): lọc trên máy, giữ thứ tự danh mục
  const query = useCatalogQuery();
  const searching = query.trim() !== '';
  const hits = useMemo(() => searchRoutes(routes, query, language), [routes, query, language]);
  const searchInput = useRef<HTMLInputElement>(null);

  return (
    <>
      {/* Hero phương án C (design-system §9.3a, v1.6): tiêu đề một hàng; hàng dưới "Gợi ý tuyến" và Mila đứng trên đồi;
          bong bóng của Mila mở ở hàng dưới cùng, Mila không đổi chỗ. Bản thiết kế của chủ dự án 2026-11-29: nút viên thuốc
          kính mờ, nền đồi có dương xỉ và cành lá, bỏ tia nắng, khoảng cách đều hơn */}
      <div className={styles.hero}>
        <HillBackdrop />
        <h1 className={styles.title}>
          <TintIcon name="leaf" className={styles.leaf} />
          {messages.screenTitle.catalog}
        </h1>
        {/* Lơ lửng (CHG-UI-2026-12-08-01) + vệt sáng (T3, design-system §4.3.1a) và tiếng "tách" khi bấm (BR-M01-019; CHG-AUDIO-2026-12-07-02) */}
        <Link className={`${styles.recommendLink} ${buttonFx.float} ${buttonFx.shine}`} to={PATHS.recommend} onClick={() => playSound('tap')}>
          <TintIcon name="compass" />
          {messages.nav.recommend}
          <TintIcon name="chevron-right" className={styles.chevron} />
        </Link>
        {/* Lá trôi, dải đồi, dương xỉ và cành lá sau Mila (dùng chung với màn Cài đặt) */}
        <CornerScenery />
        {/* Mila: lớp phủ giới thiệu và đứng ở hero (spec-Mascot §5.1; specs/005 T035, R-29) */}
        <MascotSlot id="catalog-hero" modes={['INTRO', 'DOCK']} size="catalog" />
      </div>

      {catalog.status === 'ready' && catalog.stale && (
        <SourceNotice>
          <p className={styles.notice}>{messages.catalog.stale}</p>
        </SourceNotice>
      )}

      {/* Mila minh họa cạnh câu cố định (MAS-B-006 rỗng, 007 lỗi nguồn; spec-Mascot §5.1 INLINE) */}
      {catalog.status === 'unavailable' && (
        <div className={styles.withMila}>
          <MascotFigure pose="confused" />
          <p className={styles.message}>{messages.catalog.sourceUnavailable}</p>
        </div>
      )}
      {catalog.status === 'ready' && routes.length === 0 && (
        <div className={styles.withMila}>
          <MascotFigure pose="peek" />
          <p className={styles.message}>{messages.catalog.empty}</p>
        </div>
      )}

      {/* Bướm, đom đóm, chim nhỏ bay men theo lề ở phần giữa màn (design-system §9.3c; chủ dự án chọn 2026-11-29) */}
      <ForestCritters />
      {/* Ô tìm kiếm (E-SCR-M01-001-24): chỉ khi danh mục có tuyến */}
      {routes.length > 0 && (
        <CatalogSearch
          query={query}
          inputRef={searchInput}
          onQueryChange={(next) => {
            markInteracted();
            setCatalogQuery(next);
          }}
        />
      )}
      {searching && (
        <p className="visually-hidden" role="status">
          {messages.search.count({ n: hits.length })}
        </p>
      )}
      {searching && hits.length === 0 && (
        <div className={styles.noResult}>
          <p className={styles.message}>{messages.search.noResult({ query: query.trim() })}</p>
          <button
            type="button"
            className={styles.clearSearch}
            onClick={() => {
              setCatalogQuery('');
              searchInput.current?.focus();
            }}
          >
            {messages.search.clear}
          </button>
        </div>
      )}
      <ul className={styles.list} data-testid="catalog-list" aria-busy={busy}>
        {catalog.status === 'loading' || catalog.status === 'idle'
          ? Array.from({ length: LOADING_PLACEHOLDERS }, (_, index) => (
              <li key={index} className={styles.placeholderCard} aria-hidden="true" />
            ))
          : hits.map(({ route, matchedStops }) => (
              <li key={route.routeId}>
                <RouteCard
                  route={route}
                  language={language}
                  thumbnailUrl={thumbnails.get(route.thumbnail.sourceRef)}
                  matchedStops={matchedStops}
                />
              </li>
            ))}
      </ul>

      {/* Dải rừng trang trí khép cuối danh sách, trên thanh tab nổi */}
      {/* Tìm không có kết quả: không có thẻ nào nên bỏ dải cây (khỏi lơ lửng giữa màn) */}
      {hits.length > 0 && <ForestGround />}
    </>
  );
}

/**
 * Tín hiệu cho Mila (specs/005 contracts/mascot-event-contract.md §3): trạng thái danh mục khi đổi, và lần cuộn đầu tiên
 * (du khách đang xem, Mila thôi gợi ý). Chỉ phát sự kiện, không đổi hành vi danh mục.
 */
function useCatalogMascotSignals(status: string, count: number, stale: boolean) {
  useEffect(() => {
    if (status === 'ready' || status === 'unavailable') {
      emitMascotEvent({ type: 'm01.catalog.loaded', status, count, stale, slow: false });
      return undefined;
    }
    // Còn tải sau 600 ms: báo `slow` một lần cho lần tải này (MAS-B-005)
    const id = window.setTimeout(() => emitMascotEvent({ type: 'm01.catalog.loaded', status: 'loading', count: 0, stale: false, slow: true }), SLOW_MS);
    return () => window.clearTimeout(id);
  }, [status, count, stale]);
  const interacted = useRef(false);
  // Lần cuộn hoặc lần gõ tìm kiếm đầu tiên (CHG-SEARCH-2026-11-30-01 D8): du khách đang tương tác, Mila thôi mời gợi ý
  const markInteracted = useCallback(() => {
    if (interacted.current) return;
    interacted.current = true;
    emitMascotEvent({ type: 'm01.catalog.interacted' });
  }, []);
  useEffect(() => {
    window.addEventListener('scroll', markInteracted, { passive: true });
    return () => window.removeEventListener('scroll', markInteracted);
  }, [markInteracted]);
  return markInteracted;
}
