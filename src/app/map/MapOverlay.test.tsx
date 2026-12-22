// US-MAP-02, FR-MAP-005…007: màn bản đồ toàn màn hình, đóng bằng nút Đóng / Esc, không có nút +/-, La bàn chỉ hiện khi
// đã xoay, Toàn cảnh thu về khung Vườn, nhãn VI/EN, ghi nguồn OpenStreetMap, thông báo khi không hiển thị được
// (specs/015-park-map tasks T030). MapLibre cần WebGL nên MapCanvas được thay bằng bản giả.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markGpsPromptSeen, resetGpsPromptForTest } from '../../shared/map/index';
import type { MapCanvasHandle, MapCanvasProps } from './MapCanvas';
import { MapOverlay } from './MapOverlay';

const canvas = vi.hoisted(() => ({
  props: undefined as undefined | MapCanvasProps,
  handle: { resetNorth: vi.fn(), fitPark: vi.fn(), flyTo: vi.fn(), flyToPoint: vi.fn() },
}));

vi.mock('./MapCanvas', () => ({
  MapCanvas: (props: MapCanvasProps) => {
    canvas.props = props;
    return <div data-testid="map-canvas">{props.points.map((point) => <div key={point.checkpointId}>{props.renderPoint(point)}</div>)}</div>;
  },
}));

vi.mock('./useCheckpointQrPhotos', () => ({
  useCheckpointQrPhotos: () => ({ pins: new Map(), gallery: new Map(), loading: false }),
  carouselImages: () => undefined,
}));

const ready = () => act(() => canvas.props!.onReady(canvas.handle as MapCanvasHandle));

beforeEach(() => {
  canvas.props = undefined;
  for (const fn of Object.values(canvas.handle)) fn.mockReset();
  // Các test giao diện cơ bản giả định đã qua lần hỏi GPS đầu tiên; nhóm test riêng ở cuối kiểm tra hộp thoại Mila
  markGpsPromptSeen();
  document.body.innerHTML = '<div id="root"><button type="button">Bong bóng</button></div>';
});

afterEach(() => {
  // Gỡ portal trước khi xóa body, nếu không React không tìm thấy node để gỡ
  cleanup();
  resetGpsPromptForTest();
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

  it('thanh chọn nhanh điểm dừng: bấm điểm phóng tới điểm và mở giới thiệu; bấm Tất cả thu về Toàn cảnh (OD-MAP-14)', () => {
    renderOverlay('vi');
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Khu hồ Mạc' }));
    expect(canvas.handle.flyToPoint).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Khu hồ Mạc' })).toBeTruthy();
    expect(screen.getByText(/Hồ nước tự nhiên yên bình/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tất cả' }));
    expect(canvas.handle.fitPark).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('heading', { name: 'Khu hồ Mạc' })).toBeNull();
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

  it('điểm có lượt ghé sáng lên; điểm mới chạy sóng; hiện tiến độ khám phá X/15 (OD-MAP-17)', () => {
    renderWith([CAVE, TREE], [TREE]);
    const cave = screen.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' });
    const tree = screen.getByRole('button', { name: 'Cây Chò ngàn năm, Đã quét QR' });
    expect(cave.dataset['visited']).toBe('true');
    expect(cave.querySelector('[data-pulse-ring]')).toBeNull();
    expect(tree.querySelector('[data-pulse-ring]')).not.toBeNull();
    expect(screen.getByLabelText('Đã khám phá 2/15 điểm dừng')).toBeTruthy();
  });

  it('chạm điểm mở thẻ; chạm nền bản đồ trượt đóng mượt rồi gỡ khỏi DOM', () => {
    vi.useFakeTimers();
    try {
      renderWith([CAVE]);
      fireEvent.click(screen.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' }));
      expect(screen.getByRole('heading', { name: 'Động Người Xưa' })).toBeTruthy();
      act(() => canvas.props!.onBackgroundClick());
      // Ngay sau khi bấm ra ngoài: đã ẩn khỏi screen reader và gắn data-closing để trượt xuống
      expect(screen.queryByRole('heading', { name: 'Động Người Xưa' })).toBeNull();
      const closingCard = document.querySelector('[data-point-card]');
      expect(closingCard?.getAttribute('data-closing')).toBe('true');
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(document.querySelector('[data-point-card]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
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

describe('MapOverlay — GPS cục bộ (T042; US-MAP-04, SC-MAP-004)', () => {
  type Success = (position: { coords: { latitude: number; longitude: number; accuracy: number } }) => void;
  type Failure = (error: { code: number; PERMISSION_DENIED: 1; POSITION_UNAVAILABLE: 2; TIMEOUT: 3 }) => void;
  const geo = { watchPosition: vi.fn(), clearWatch: vi.fn(), success: undefined as undefined | Success, failure: undefined as undefined | Failure };
  const fix = (latitude: number, longitude: number) => act(() => geo.success!({ coords: { latitude, longitude, accuracy: 15 } }));

  beforeEach(() => {
    geo.watchPosition.mockReset().mockImplementation((success: Success, failure: Failure) => {
      geo.success = success;
      geo.failure = failure;
      return 9;
    });
    geo.clearWatch.mockReset();
    vi.stubGlobal('navigator', { ...navigator, geolocation: { watchPosition: geo.watchPosition, clearWatch: geo.clearWatch } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mặc định tắt: ẩn hoàn toàn thanh GPS cố định và chưa gọi geolocation (OD-MAP-27)', () => {
    renderOverlay();
    ready();
    expect(screen.queryByRole('status')).toBeNull();
    expect(geo.watchPosition).not.toHaveBeenCalled();
    expect(canvas.props!.user).toBeNull();
  });

  it('bật vị trí trong Vườn: hiện trạng thái đang tìm rồi tự ẩn khi có chấm xanh; không hiện dòng khoảng cách trong thẻ (OD-MAP-17, OD-MAP-27)', () => {
    renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    expect(screen.getByRole('status').textContent).toContain('Đang xác định vị trí…');
    fix(20.25, 105.715);
    expect(screen.queryByRole('status')).toBeNull();
    expect(canvas.props!.user).toEqual({ position: { lat: 20.25, lng: 105.715 }, accuracy: 15 });
    fireEvent.click(screen.getByRole('button', { name: 'Động Người Xưa, Chưa quét' }));
    expect(screen.queryByText(/^Cách ước tính \d/)).toBeNull();
  });

  it('"Vị trí của tôi" bay tới vị trí khi trong Vườn', () => {
    renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    fix(20.3, 105.65);
    expect(canvas.handle.flyTo).toHaveBeenCalledWith({ lat: 20.3, lng: 105.65 });
  });

  it('ở chế độ offline ngoài Vườn: giữ khung Vườn, hiện thẻ báo gọn đóng được', () => {
    renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    fix(21.0285, 105.8542);
    expect(canvas.handle.flyTo).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('Bạn đang ở ngoài khu vực phạm vi');
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo vị trí' }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ở chế độ online ngoài Vườn (Hà Nội): bay thẳng tới vị trí hiện tại, ẩn thanh GPS và hiện nguồn OpenFreeMap (OD-MAP-24, OD-MAP-25, OD-MAP-27)', () => {
    renderOverlay();
    act(() => canvas.props!.onModeChange?.('online'));
    ready();
    expect(screen.getByText('© OpenFreeMap · © OpenStreetMap')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    fix(21.0285, 105.8542);
    expect(canvas.handle.flyTo).toHaveBeenCalledWith({ lat: 21.0285, lng: 105.8542 });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('từ chối quyền trên iPhone Safari: hiện nút Thử lại, Cách bật hướng dẫn 2 bước iOS và nút đóng (OD-MAP-27)', () => {
    vi.stubGlobal('navigator', {
      ...navigator,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1',
      geolocation: { watchPosition: geo.watchPosition, clearWatch: geo.clearWatch },
    });
    renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    act(() => geo.failure!({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }));
    expect(screen.getByRole('status').textContent).toContain('Trình duyệt chưa được cấp quyền vị trí');
    fireEvent.click(screen.getByRole('button', { name: 'Cách bật' }));
    expect(screen.getByText(/Trang web Safari/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Toàn cảnh' })).toBeTruthy();
  });

  it('mở bản đồ lần đầu: hiện hộp thoại Mila hỏi 1 lần; bấm "Bật vị trí" gọi geolocation ngay, bấm "Để sau" không hỏi lại (OD-MAP-26)', () => {
    resetGpsPromptForTest();
    const { unmount } = renderOverlay();
    ready();
    expect(screen.getByRole('alertdialog', { name: 'Bật vị trí để xem bạn đang ở đâu nhé?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(geo.watchPosition).not.toHaveBeenCalled();
    unmount();

    // Mở lại bản đồ: không hiện hộp thoại lần thứ 2
    renderOverlay();
    ready();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('mở bản đồ lần đầu và bấm "Bật vị trí" trên hộp thoại Mila: gọi geolocation và bay tới Hà Nội khi online (OD-MAP-26)', () => {
    resetGpsPromptForTest();
    renderOverlay();
    act(() => canvas.props!.onModeChange?.('online'));
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Bật vị trí' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    fix(21.0285, 105.8542);
    expect(canvas.handle.flyTo).toHaveBeenCalledWith({ lat: 21.0285, lng: 105.8542 });
  });

  it('đóng bản đồ dừng theo dõi vị trí ngay', () => {
    const { unmount } = renderOverlay();
    ready();
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí của tôi' }));
    unmount();
    expect(geo.clearWatch).toHaveBeenCalledWith(9);
  });
});
