// Thẻ tuyến của SCR-M01-001 (E-SCR-M01-001-06…14; US-M01-02 mục 1, 4). Ảnh lỗi → placeholder trung tính,
// thẻ vẫn bấm được; trường vắng không có chữ thay thế (SR-SCR-M01-001-005). CHG-CARD-2026-11-30-01: thời gian gọn, chip
// hướng dẫn viên thay mức độ, "Xem chi tiết ›" thay dấu cần tải trước.
import { useState } from 'react';
import { Link } from 'react-router';
import { PATHS } from '../../../app/paths';
import type { LanguageCode } from '../../../shared/contracts/languagePreference';
import type { PublishedRoute } from '../../../shared/contracts/publishedRoute';
import { useReveal } from '../../../shared/motion/index';
import { TintIcon } from '../../../shared/ui/Icon';
import { formatDistanceKm, formatDurationShort } from '../format';
import { messagesFor } from '../i18n';
import styles from './RouteCard.module.css';

const STAT_ICONS = ['route-stops', 'distance', 'clock'] as const;

export function RouteCard({
  route,
  language,
  thumbnailUrl,
  matchedStops = [],
}: {
  route: PublishedRoute;
  language: LanguageCode;
  thumbnailUrl: string | undefined;
  /** Điểm dừng khớp từ khóa tìm kiếm (E-SCR-M01-001-25; FR-M01-015) */
  matchedStops?: readonly string[];
}) {
  const messages = messagesFor(language);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = thumbnailUrl !== undefined && !imageFailed;
  // Thẻ dưới màn đầu hiện dần khi cuộn tới, một lần (specs/006 R-08)
  const reveal = useReveal(`route-card-${route.routeId}`);
  // CHG-GUIDE-2026-11-30-02: "Cần hướng dẫn viên" nghĩa là BẮT BUỘC (cung đường nguy hiểm), loại trừ "Tự tham quan".
  // Có GUIDE_CO_HUONG_DAN_VIEN → "Cần hướng dẫn viên" (icon cờ), kể cả khi dữ liệu còn mang cả hai (an toàn trước);
  // chỉ có GUIDE_TU_THAM_QUAN → "Tự đi được" (icon giày); chưa có guideTags → không có chip
  const guideTags = route.guideTags ?? [];
  const guide = guideTags.includes('GUIDE_CO_HUONG_DAN_VIEN') ? 'required' : guideTags.includes('GUIDE_TU_THAM_QUAN') ? 'self' : undefined;
  const stats = messages.catalog.stats({
    n: route.checkpointCount,
    km: formatDistanceKm(route.distanceKm, language),
    min: route.durationMin,
  });
  // Hiện thời gian gọn (1h45', 3h); trình đọc màn hình vẫn nghe câu đầy đủ "105 phút" ở trên
  const visibleStats = stats.split(' · ').map((part, index) => (index === 2 ? formatDurationShort(route.durationMin, language) : part));

  return (
    <Link className={styles.card} to={PATHS.routeDetail(route.routeId)} ref={reveal}>
      <div className={styles.media}>
        {showImage ? (
          <img className={styles.thumbnail} src={thumbnailUrl} alt="" loading="lazy" onError={() => setImageFailed(true)} />
        ) : (
          <div className={styles.thumbnail} data-testid="thumbnail-placeholder" aria-hidden="true" />
        )}
        {/* Tên tuyến nổi trên nửa dưới ảnh đã làm mờ */}
        <h2 className={styles.name}>
          <span className={styles.pin}>
            <TintIcon name="map-pin" />
          </span>
          {route.name[language]}
        </h2>
      </div>
      <div className={styles.body}>
        <p className={styles.description}>{route.shortDescription[language]}</p>
        {matchedStops.length > 0 && (
          <p className={styles.matched}>
            <TintIcon name="map-pin" className={styles.matchedIcon} />
            {messages.search.matchedStops({ names: matchedStops.join(', ') })}
          </p>
        )}
        <p className={styles.stats}>
          {/* Chữ đầy đủ theo bảng copy cho trình đọc màn hình; ba mục có icon chỉ để nhìn */}
          <span className="visually-hidden">{stats}</span>
          <span className={styles.statItems} aria-hidden="true">
            {visibleStats.map((part, index) => (
              <span className={styles.statItem} key={index}>
                <TintIcon name={STAT_ICONS[index] ?? 'clock'} />
                {part}
              </span>
            ))}
          </span>
        </p>
        <p className={styles.chips}>
          {guide && (
            <span className={styles.guideChip}>
              <TintIcon name={guide === 'self' ? 'shoe' : 'flag'} />
              {guide === 'self' ? messages.catalog.selfGuided : messages.catalog.guideRequired}
            </span>
          )}
          {/* Cả thẻ là liên kết; dòng này chỉ cho thấy bấm được (không phải liên kết lồng) */}
          <span className={styles.more} aria-hidden="true">
            {messages.catalog.viewDetails}
            <TintIcon name="chevron-right" />
          </span>
        </p>
      </div>
    </Link>
  );
}
