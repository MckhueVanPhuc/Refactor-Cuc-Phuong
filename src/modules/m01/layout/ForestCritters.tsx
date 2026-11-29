// Bướm, đom đóm và chim nhỏ bay chầm chậm ở phần giữa màn Danh mục tuyến và Cài đặt (design-system §9.3c). Từ
// 2026-11-30 (chủ dự án: "hơi rối mắt") lớp này nằm SAU nội dung: thẻ và các khối của trang vẽ đè lên, con vật chỉ lộ ra
// ở lề, khe giữa các thẻ và nền trống. Bướm và chim bay xuyên ngang màn từ mép này sang mép kia rồi nghỉ ngoài màn; đom
// đóm lơ lửng trong lề. Dải bay bắt đầu dưới hero (ô Gợi ý tuyến và Mila); không nhận con trỏ.
// Trang trí T3 (design-system §4.3.1): chỉ chạy khi trang trí bật; công tắc "Hiệu ứng chuyển động", giảm chuyển động và
// tiết kiệm dữ liệu đều tắt hẳn; ẩn với công nghệ hỗ trợ.
import { TintIcon } from '../../../shared/ui/Icon';
import styles from './ForestCritters.module.css';

const FIREFLIES = ['fireflyA', 'fireflyB', 'fireflyC', 'fireflyD'] as const;

export function ForestCritters() {
  return (
    <div className={styles.band} aria-hidden="true" data-forest-critters="">
      <span className={`${styles.path} ${styles.butterflyA}`}>
        <TintIcon name="butterfly" className={styles.butterfly} />
      </span>
      <span className={`${styles.path} ${styles.butterflyB}`}>
        <TintIcon name="butterfly" className={`${styles.butterfly} ${styles.butterflySmall}`} />
      </span>
      <span className={`${styles.path} ${styles.birdPath}`}>
        <TintIcon name="bird" className={styles.bird} />
      </span>
      {FIREFLIES.map((name) => (
        <span key={name} className={`${styles.path} ${styles[name]}`}>
          <TintIcon name="firefly" className={styles.firefly} />
        </span>
      ))}
    </div>
  );
}
