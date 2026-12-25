// Cảnh rừng trang trí dùng chung của màn Danh mục tuyến (SCR-M01-001) và Cài đặt (SCR-M01-004): góc trên phải (lá trôi,
// dải đồi, dương xỉ và cành lá) và dải cây cuối trang (design-system §9.3a, §9.3d; chủ dự án 2026-11-29).
import { TintIcon } from '../../../shared/ui/Icon';
import styles from './ForestScenery.module.css';

/** Đồi xanh đậm phía sau đầu màn, phần tử con đầu tiên của hero (design-system §9.3a, §9.3d; người dùng chốt 2026-12-25) */
export function HillBackdrop() {
  return <div className={styles.hill} aria-hidden="true" data-hill-backdrop="" />;
}

/**
 * Lá trôi và cảnh nền tĩnh, đặt vào vùng lưới `scene` của màn cha. Trả về hai `span` anh em (không bọc) để màn cha xếp
 * chung lưới với Mila; màn cha đặt `--scenery-size`.
 */
export function CornerScenery() {
  return (
    <>
      {/* Lá trôi (design-system §4.3.1 T3; specs/006 US8): chỉ trang trí, lặp liên tục, công tắc dừng */}
      <span className={styles.decor} aria-hidden="true" data-hero-decor="">
        <TintIcon name="leaf" className={`${styles.drift} ${styles.driftA}`} />
        <TintIcon name="leaf" className={`${styles.drift} ${styles.driftB}`} />
      </span>
      {/* Cảnh nền tĩnh: dải đồi, dương xỉ và cành lá */}
      <span className={styles.scenery} aria-hidden="true">
        <TintIcon name="hero-ferns" className={styles.ferns} />
        <TintIcon name="hills" className={styles.hills} />
      </span>
    </>
  );
}

/** Dải cây cuối trang, ngay trên thanh tab nổi */
export function ForestGround({ className }: { className?: string | undefined }) {
  return (
    <div className={className ? `${styles.ground} ${className}` : styles.ground} aria-hidden="true" data-forest-ground="">
      <TintIcon name="forest-band" className={styles.forestBand} />
    </div>
  );
}
