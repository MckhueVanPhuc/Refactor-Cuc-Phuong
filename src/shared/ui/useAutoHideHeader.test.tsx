import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAutoHideHeader } from './useAutoHideHeader';

function Probe({ resetKey }: { resetKey?: string }) {
  const { hidden, scrolled } = useAutoHideHeader(resetKey);
  return <header data-hidden={hidden ? 'true' : undefined} data-scrolled={scrolled ? 'true' : undefined} />;
}

function scrollToY(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

beforeEach(() => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
});

afterEach(() => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
});

describe('useAutoHideHeader', () => {
  it('luôn hiện ở đầu trang và không ẩn khi cuộn chưa vượt ngưỡng đầu trang', () => {
    render(<Probe resetKey="/routes" />);
    const header = screen.getByRole('banner');
    expect(header.getAttribute('data-hidden')).toBeNull();
    expect(header.getAttribute('data-scrolled')).toBeNull();

    scrollToY(40);
    expect(header.getAttribute('data-hidden')).toBeNull();
    expect(header.getAttribute('data-scrolled')).toBe('true');
  });

  it('cuộn xuống quá ngưỡng thì ẩn, cuộn lên nhẹ thì hiện lại ngay', () => {
    render(<Probe resetKey="/routes" />);
    const header = screen.getByRole('banner');

    scrollToY(120);
    expect(header.getAttribute('data-hidden')).toBe('true');
    expect(header.getAttribute('data-scrolled')).toBe('true');

    // Nhích lên quá nhỏ (< 8px) chưa làm nhảy trạng thái
    scrollToY(116);
    expect(header.getAttribute('data-hidden')).toBe('true');

    // Cuộn lên đủ ngưỡng → hiện lại, vẫn giữ scrolled
    scrollToY(104);
    expect(header.getAttribute('data-hidden')).toBeNull();
    expect(header.getAttribute('data-scrolled')).toBe('true');

    // Cuộn xuống lại → ẩn tiếp
    scrollToY(140);
    expect(header.getAttribute('data-hidden')).toBe('true');

    // Kéo về sát đầu trang → hiện lại và bỏ scrolled
    scrollToY(0);
    expect(header.getAttribute('data-hidden')).toBeNull();
    expect(header.getAttribute('data-scrolled')).toBeNull();
  });

  it('đổi màn (resetKey) đặt lại trạng thái hiện thanh header', () => {
    const { rerender } = render(<Probe resetKey="/routes" />);
    const header = screen.getByRole('banner');

    scrollToY(200);
    expect(header.getAttribute('data-hidden')).toBe('true');

    rerender(<Probe resetKey="/offline" />);
    expect(header.getAttribute('data-hidden')).toBeNull();
  });
});
