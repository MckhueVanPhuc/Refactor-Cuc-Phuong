// US-MAP-03.6, FR-MAP-008: thẻ điểm dừng khi chạm (specs/015-park-map tasks T035).
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { MappedParkCheckpoint } from '../../shared/map/index';
import { MapPointCard, SHEET_CLOSE_THRESHOLD } from './MapPointCard';
import { MapPointMarker } from './MapPointMarker';

const point: MappedParkCheckpoint = {
  checkpointId: 'A',
  name: { vi: 'Động Người Xưa', en: 'Prehistoric Man Cave' },
  position: { lat: 20.29362, lng: 105.66837 },
};

describe('MapPointCard', () => {
  it('hiện tên và trạng thái "Đã quét QR" theo tiếng Việt', () => {
    render(<MapPointCard point={point} language="vi" visited />);
    expect(screen.getByRole('heading', { name: 'Động Người Xưa' })).toBeTruthy();
    expect(screen.getByText('Đã quét QR')).toBeTruthy();
  });

  it('chưa quét và tiếng Anh: chỉ hiện tên, không hiện chữ "Not scanned yet"', () => {
    render(<MapPointCard point={point} language="en" visited={false} />);
    expect(screen.getByRole('heading', { name: 'Prehistoric Man Cave' })).toBeTruthy();
    expect(screen.queryByText('Not scanned yet')).toBeNull();
  });

  it('không ghi "đã đến"/"tới nơi" và không có nút mở bài thuyết minh', () => {
    const { container } = render(<MapPointCard point={point} language="vi" visited />);
    expect(container.textContent).not.toMatch(/đã đến|tới nơi|arrived/i);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('không hiển thị dòng khoảng cách ước tính "Cách ước tính" / "Approx." (OD-MAP-17)', () => {
    const { container } = render(<MapPointCard point={point} language="en" visited={false} />);
    expect(container.textContent).not.toMatch(/Cách ước tính|Approx\./i);
  });

  it('điểm dừng mẫu có nội dung giới thiệu tĩnh: đổi song ngữ VI/EN theo ngôn ngữ chọn (OD-MAP-15)', () => {
    const cavePoint: MappedParkCheckpoint = {
      checkpointId: '9e7d1a73-50a9-4fc9-9125-880c7700a29c',
      name: { vi: 'Động Người Xưa', en: 'Prehistoric Man Cave' },
      position: { lat: 20.29362, lng: 105.66837 },
    };
    const { rerender } = render(<MapPointCard point={cavePoint} language="vi" visited={false} />);
    expect(screen.getByText('KHẢO CỔ · HANG ĐỘNG')).toBeTruthy();
    expect(screen.getByText(/Di chỉ khảo cổ học quan trọng/)).toBeTruthy();
    expect(screen.getByText('Thời điểm đẹp nhất')).toBeTruthy();

    rerender(<MapPointCard point={cavePoint} language="en" visited />);
    expect(screen.getByText('ARCHAEOLOGY · CAVE')).toBeTruthy();
    expect(screen.getByText(/most significant archaeological sites/)).toBeTruthy();
    expect(screen.getByText('Best Time')).toBeTruthy();
  });

  it('hiển thị ảnh QR trong carousel kèm bộ đếm 1/N và không có nút dấu X', () => {
    const { container } = render(
      <MapPointCard
        point={point}
        language="vi"
        visited={false}
        qrImages={['https://example.test/a.jpg', 'https://example.test/b.jpg']}
        onClose={() => {}}
      />,
    );
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(screen.getByText('1/2')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('vuốt xuống quá ngưỡng ở thanh kéo sẽ đóng Bottom Sheet', () => {
    const onClose = vi.fn();
    const { container } = render(<MapPointCard point={point} language="vi" visited={false} onClose={onClose} />);
    const handle = container.querySelector('[data-sheet-handle]')!;
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: 200 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 200 + SHEET_CLOSE_THRESHOLD + 20 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 200 + SHEET_CLOSE_THRESHOLD + 20 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('MapPointMarker', () => {
  const marker = (props: Partial<Parameters<typeof MapPointMarker>[0]> = {}) =>
    render(<MapPointMarker point={point} language="vi" visited={false} pulse={false} selected={false} onSelect={() => {}} {...props} />);

  it('tên theo ngôn ngữ ở nhãn đọc, không có số thứ tự (nhãn chữ trên bản đồ do lớp park-point-labels vẽ)', () => {
    marker();
    const button = screen.getByRole('button', { name: 'Động Người Xưa, Chưa quét' });
    expect(button.textContent).toBe('');
  });

  it('điểm đã quét: đánh dấu sáng và đọc "Đã quét QR"', () => {
    marker({ visited: true, language: 'en' });
    const button = screen.getByRole('button', { name: 'Prehistoric Man Cave, QR scanned' });
    expect(button.dataset['visited']).toBe('true');
  });

  it('sóng chỉ có khi được yêu cầu; nhãn pill nổi bật hiện khi phóng gần hoặc chọn điểm (OD-MAP-19)', () => {
    const { container, rerender } = marker({ visited: true, pulse: true, showLabel: true });
    expect(container.querySelector('[data-pulse-ring]')).not.toBeNull();
    expect(screen.getByText('Động Người Xưa')).toBeTruthy();
    rerender(<MapPointMarker point={point} language="vi" visited pulse={false} selected={false} onSelect={() => {}} />);
    expect(container.querySelector('[data-pulse-ring]')).toBeNull();
    expect(screen.queryByText('Động Người Xưa')).toBeNull();
  });
});
