// Lỗi trong bong bóng hay màn bản đồ (WebGL, dữ liệu bản đồ) không được làm hỏng màn M01/M02 đang xem
// (spec-Map US-MAP-03.8; specs/015-park-map tasks T024): Park Map ẩn tới khi tải lại trang.
import { Component, type ReactNode } from 'react';

export class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
