// Hoãn việc không gấp (nạp Sentry, analytics) tới lúc trình duyệt rảnh, tối đa `timeoutMs`, để không tranh CPU với lúc
// trang đang dựng. Đo trên Production 2026-12-10 (Fast 3G, CPU 4×, trang Danh mục): chặn hai nhóm script này làm TBT
// trung vị giảm 397 → 283 ms (báo cáo hiệu năng 2026-12-08 §8.4 P4). Đổi lại: lỗi xảy ra trước khi Sentry nạp xong có
// thể không được gửi.
type IdleWindow = {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
};

export function whenIdle(task: () => void, timeoutMs = 3000, target: IdleWindow & Pick<Window, 'setTimeout'> = window): void {
  if (typeof target.requestIdleCallback === 'function') {
    target.requestIdleCallback(task, { timeout: timeoutMs });
    return;
  }
  // Safari chưa có requestIdleCallback: chờ một khoảng ngắn sau khi trang dựng xong
  target.setTimeout(task, Math.min(timeoutMs, 1500));
}
