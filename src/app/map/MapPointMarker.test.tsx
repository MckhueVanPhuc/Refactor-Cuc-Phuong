// OD-MAP-20: mọi trạng thái ảnh dùng chung một khung pin, không còn icon lá.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MAPPED_CHECKPOINTS } from '../../shared/map/index';
import { MapPointMarker } from './MapPointMarker';

const point = MAPPED_CHECKPOINTS[0]!;
const marker = (props: { photoUrl?: string; photoLoading?: boolean }) => {
  render(<MapPointMarker point={point} language="vi" visited pulse={false} selected={false} onSelect={() => {}} {...props} />);
  return screen.getByRole('button').querySelector('[data-photo]')!;
};

describe('MapPointMarker', () => {
  it('đang tải → khung chờ, không icon', () => {
    const frame = marker({ photoLoading: true });
    expect(frame.getAttribute('data-photo')).toBe('loading');
    expect(frame.querySelector('img')).toBeNull();
  });

  it('có ảnh → hiện ảnh dù vẫn đang cập nhật', () => {
    const frame = marker({ photoUrl: 'blob:1', photoLoading: true });
    expect(frame.getAttribute('data-photo')).toBe('ready');
    expect(frame.querySelector('img')?.getAttribute('src')).toBe('blob:1');
  });

  it('điểm quét gần nhất có chú thích và nhãn đọc riêng; điểm đã quét khác thì không (OD-MAP-23)', () => {
    const base = { point, language: 'vi', visited: true, pulse: false, selected: false, onSelect: () => {} } as const;
    const { rerender } = render(<MapPointMarker {...base} latest />);
    const button = screen.getByRole('button', { name: `${point.name.vi}, Đã quét QR, Điểm bạn quét gần nhất` });
    expect(button.textContent).toContain('Vừa quét');
    rerender(<MapPointMarker {...base} />);
    expect(screen.getByRole('button', { name: `${point.name.vi}, Đã quét QR` }).textContent).not.toContain('Vừa quét');
  });

  it('không có ảnh → vẫn là khung pin', () => {
    expect(marker({}).getAttribute('data-photo')).toBe('none');
  });
});
