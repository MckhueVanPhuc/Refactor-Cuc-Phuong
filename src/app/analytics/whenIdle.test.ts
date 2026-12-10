// Hoãn tới lúc trình duyệt rảnh (báo cáo hiệu năng 2026-12-08 §8.4 P4).
import { describe, expect, it, vi } from 'vitest';
import { whenIdle } from './whenIdle';

describe('whenIdle', () => {
  it('dùng requestIdleCallback kèm timeout khi trình duyệt có', () => {
    const requestIdleCallback = vi.fn();
    const setTimeout = vi.fn();
    const task = vi.fn();
    whenIdle(task, 3000, { requestIdleCallback, setTimeout } as never);
    expect(requestIdleCallback).toHaveBeenCalledWith(task, { timeout: 3000 });
    expect(setTimeout).not.toHaveBeenCalled();
  });

  it('không có requestIdleCallback (Safari): đặt hẹn giờ tối đa 1,5 s', () => {
    const setTimeout = vi.fn();
    const task = vi.fn();
    whenIdle(task, 3000, { setTimeout } as never);
    expect(setTimeout).toHaveBeenCalledWith(task, 1500);
  });
});
