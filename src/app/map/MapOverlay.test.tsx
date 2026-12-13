// US-MAP-02, FR-MAP-005…007: màn bản đồ toàn màn hình, đóng bằng nút Đóng / Esc, không có nút +/-, La bàn chỉ hiện khi
// đã xoay, Toàn cảnh thu về khung Vườn, nhãn VI/EN, ghi nguồn OpenStreetMap, thông báo khi không hiển thị được
// (specs/015-park-map tasks T030). MapLibre cần WebGL nên MapCanvas được thay bằng bản giả.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapCanvasHandle, MapCanvasProps } from './MapCanvas';
import { MapOverlay } from './MapOverlay';

const canvas = vi.hoisted(() => ({
  props: undefined as undefined | MapCanvasProps,
  handle: { resetNorth: vi.fn(), fitPark: vi.fn(), flyTo: vi.fn() },
}));

vi.mock('./MapCanvas', () => ({
  MapCanvas: (props: MapCanvasProps) => {
    canvas.props = props;
    return <div data-testid="map-canvas">{props.points.map((point) => <div key={point.checkpointId}>{props.renderPoint(point)}</div>)}</div>;
  },
}));

const ready = () => act(() => canvas.props!.onReady(canvas.handle as MapCanvasHandle));

beforeEach(() => {
  canvas.props = undefined;
  for (const fn of Object.values(canvas.handle)) fn.mockReset();
  document.body.innerHTML = '<div id="root"><button type="button">Bong bóng</button></div>';
});

afterEach(() => {
  // Gỡ portal trước khi xóa body, nếu không React không tìm thấy node để gỡ
  cleanup();
  document.body.innerHTML = '';
});

const renderOverlay = (language: 'vi' | 'en' = 'vi') => {
  const onClose = vi.fn();
  const utils = render(<MapOverlay language={language} onClose={onClose} visitedIds={[]} pulseIds={[]} />, {
    container: document.body.appendChild(document.createElement('div')),
  });
  return { ...utils, onClose };
};

describe('MapOverlay', () => {
  it('là hộp thoại toàn màn hình tên "Bản đồ VQG Cúc Phương", phần còn lại của app bị khóa', () => {
    renderOverlay();
    const dialog = screen.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById('root')?.hasAttribute('inert')).toBe(true);
  });

  it('focus vào nút Đóng khi mở; bấm Đóng hoặc Esc thì đóng', () => {
    const { onClose } = renderOverlay();
    const close = screen.getByRole('button', { name: 'Đóng bản đồ' });
    expect(document.activeElement).toBe(close);
    fireEvent.click(close);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('đóng thì mở khóa phần còn lại của app', () => {
    const { unmount } = renderOverlay();
    unmount();
    expect(document.getElementById('root')?.hasAttribute('inert')).toBe(false);
  });

  it('không có nút phóng to/thu nhỏ +/-', () => {
    renderOverlay();
    ready();
    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent ?? '');
    expect(names.filter((name) => /^[+−-]$|zoom|phóng|thu nhỏ/i.test(name))).toEqual([]);
  });

  it('La bàn ẩn khi hướng Bắc, hiện khi đã xoay và bấm thì quay về hướng Bắc', () => {
    renderOverlay();
    ready();
    expect(screen.queryByRole('button', { name: 'Quay về hướng Bắc' })).toBeNull();
    act(() => canvas.props!.onBearingChange(32));
    fireEvent.click(screen.getByRole('button', { name: 'Quay về hướng Bắc' }));
    expect(canvas.handle.resetNorth).toHaveBeenCalledTimes(1);
    act(() => canvas.props!.onBearingChange(0));
    expect(screen.queryByRole('button', { name: 'Quay về hướng Bắc' })).toBeNull();
  });

  it('Toàn cảnh thu về khung Vườn', () => {
    renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Toàn cảnh' }));
    expect(canvas.handle.fitPark).toHaveBeenCalledTimes(1);
  });

  it('nhãn tiếng Anh theo ngôn ngữ', () => {
    renderOverlay('en');
    ready();
    expect(screen.getByRole('dialog', { name: 'Cuc Phuong Park Map' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close map' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Overview' })).toBeTruthy();
  });

  it('đổi ngôn ngữ khi đang mở thì nhãn đổi ngay', () => {
    const { rerender } = renderOverlay('vi');
    rerender(<MapOverlay language="en" onClose={() => {}} visitedIds={[]} pulseIds={[]} />);
    expect(screen.getByRole('button', { name: 'Close map' })).toBeTruthy();
  });

  it('có dòng ghi nguồn "© OpenStreetMap"', () => {
    renderOverlay();
    expect(screen.getByText('© OpenStreetMap')).toBeTruthy();
  });

  it('không hiển thị được bản đồ: thông báo ngắn song ngữ kèm nút Đóng (MSG-MAP-014)', () => {
    const { onClose } = renderOverlay();
    act(() => canvas.props!.onError());
    expect(screen.getByText('Thiết bị không hiển thị được bản đồ lúc này')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Toàn cảnh' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng bản đồ' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('MapOverlay — điểm dừng (US-MAP-03)', () => {
  const CAVE = '9e7d1a73-50a9-4fc9-9125-880c7700a29c';
  const TREE = '76239a4b-bd7d-4669-8c40-636b7a638a84';
  const renderWith = (visitedIds: string[], pulseIds: string[] = []) => {
    const onClose = vi.fn();
    render(<MapOverlay language="vi" onClose={onClose} visitedIds={visitedIds} pulseIds={pulseIds} />, {
      container: document.body.appendChild(document.createElement('div')),
    });
    return { onClose };
  };

  it('vẽ đủ 15 điểm có tọa độ, không vẽ 2 điểm chưa có tọa độ', () => {
    renderWith([]);
    expect(screen.getAllByRole('button', { name: /, (Chưa quét|Đã quét QR)$/ })).toHaveLength(15);
    expect(screen.queryByRole('button', { name: /^Vách đá hóa thạch/ })).toBeNull();
  });

  it('điểm có lượt ghé sáng lên; điểm mới chạy sóng', () => {
    renderWith([CAVE, TREE], [TREE]);
    const cave = screen.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' });
    const tree = screen.getByRole('button', { name: 'Cây Chò ngàn năm, Đã quét QR' });
    expect(cave.dataset['visited']).toBe('true');
    expect(cave.querySelector('[data-pulse-ring]')).toBeNull();
    expect(tree.querySelector('[data-pulse-ring]')).not.toBeNull();
  });

  it('chạm điểm mở thẻ; chạm nền bản đồ đóng thẻ', () => {
    renderWith([CAVE]);
    fireEvent.click(screen.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' }));
    expect(screen.getByRole('heading', { name: 'Động Người Xưa' })).toBeTruthy();
    act(() => canvas.props!.onBackgroundClick());
    expect(screen.queryByRole('heading', { name: 'Động Người Xưa' })).toBeNull();
  });

  it('Esc đóng thẻ trước, lần sau mới đóng bản đồ', () => {
    const { onClose } = renderWith([]);
    fireEvent.click(screen.getByRole('button', { name: 'Động Người Xưa, Chưa quét' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('heading', { name: 'Động Người Xưa' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
