// Nút Back của điện thoại/trình duyệt đóng màn bản đồ thay vì rời màn đang xem (spec-Map US-MAP-02.2, FR-MAP-005;
// specs/015-park-map tasks T034; research R-10). Cùng cách với lớp phủ giới thiệu Mila (MascotIntro): thêm một mục lịch
// sử cùng URL và cùng state của router khi mở (router thấy cùng vị trí, không điều hướng), nghe `popstate`; đóng bằng
// cách khác thì lùi lại mục đó. Mục được thêm ở lượt sau và hủy nếu effect bị dọn ngay (StrictMode), nên không có
// `history.back()` thừa.
import { useEffect, useRef } from 'react';

export function useBackCloses(active: boolean, onClose: () => void): void {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!active) return undefined;
    let pushed = false;
    let popped = false;
    const push = window.setTimeout(() => {
      window.history.pushState(window.history.state, '', window.location.href);
      pushed = true;
    }, 0);
    const onPop = () => {
      popped = true;
      close.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.clearTimeout(push);
      window.removeEventListener('popstate', onPop);
      if (pushed && !popped) window.history.back();
    };
  }, [active]);
}
