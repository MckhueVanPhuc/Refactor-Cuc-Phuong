// Bướm, đom đóm và chim nhỏ bay chầm chậm ở phần giữa màn Danh mục tuyến và Cài đặt (chủ dự án chọn phương án B có
// chỉnh, 2026-11-29; áp cho Cài đặt cùng ngày; design-system §9.3c). Lớp cố định theo màn hình, nằm trên danh sách nhưng dưới thanh app và thanh tab; dải
// bay bắt đầu dưới hero (ô Gợi ý tuyến và Mila). Con vật chủ yếu bay men theo lề hai bên, chỉ thỉnh thoảng băng nhanh qua
// thẻ (vài giây), không dừng trên thẻ; không nhận con trỏ nên không cản bấm thẻ.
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
