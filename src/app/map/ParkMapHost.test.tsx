// FR-MAP-001 / US-MAP-01.6: bong bóng ẩn ở /admin, /scan và khi có nguồn giữ ẩn; lỗi bản đồ không làm vỡ trang
// (specs/015-park-map tasks T022).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeLanguagePreference } from '../../modules/m01/storage/languageWriter';
import { checkpointVisitsTable, playSessionsTable } from '../../modules/m02/storage/tables';
import { holdMapHidden, recordMapFreeScan, recordMapLastScan, recordMapTripScan, requestMapReplay, resetFreeMapScansForTest } from '../../shared/map/index';
import { resetSeenVisitsForTest } from '../../shared/map/seenVisits';
import { resetMapHiddenForTest } from '../../shared/map/visibility';
import { MapBoundary } from './MapBoundary';
import { mapMessages } from './i18n';
import { MapOverlayShell } from './MapOverlayShell';
import type { MapCanvasProps } from './MapCanvas';
import { ParkMapHost } from './ParkMapHost';

// MapLibre cần WebGL: màn bản đồ dùng canvas giả
vi.mock('./MapCanvas', () => ({
  MapCanvas: (props: MapCanvasProps) => (
    <div data-testid="map-canvas">{props.points.map((point) => <div key={point.checkpointId}>{props.renderPoint(point)}</div>)}</div>
  ),
}));

vi.mock('./useCheckpointQrPhotos', () => ({
  useCheckpointQrPhotos: () => ({ pins: new Map(), gallery: new Map(), loading: false }),
  carouselImages: () => undefined,
}));

afterEach(() => {
  resetMapHiddenForTest();
  resetSeenVisitsForTest();
  resetFreeMapScansForTest();
  localStorage.clear();
});

const bubble = () => screen.queryByRole('button', { name: /^(Mở bản đồ|Open map)$/ });

describe('ParkMapHost', () => {
  it('hiện bong bóng trên màn du khách', () => {
    render(<ParkMapHost pathname="/" />);
    expect(bubble()).not.toBeNull();
  });

  it('nhãn theo LanguagePreference', async () => {
    await act(async () => writeLanguagePreference('en'));
    render(<ParkMapHost pathname="/trip" />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open map' })).toBeTruthy());
    await act(async () => writeLanguagePreference('vi'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mở bản đồ' })).toBeTruthy());
  });

  it.each(['/admin', '/admin/checkpoints', '/scan'])('ẩn ở %s', (pathname) => {
    render(<ParkMapHost pathname={pathname} />);
    expect(bubble()).toBeNull();
  });

  it('ẩn khi có nguồn giữ ẩn và hiện lại khi nhả', () => {
    render(<ParkMapHost pathname="/" />);
    let release = () => {};
    act(() => {
      release = holdMapHidden('dialog');
    });
    expect(bubble()).toBeNull();
    act(() => release());
    expect(bubble()).not.toBeNull();
  });
});

describe('MapBoundary', () => {
  function Broken(): never {
    throw new Error('WebGL hỏng');
  }

  it('lỗi bên trong bản đồ bị chặn, phần còn lại của trang vẫn render', () => {
    const consoleError = console.error;
    console.error = () => {};
    try {
      render(
        <div>
          <p>Nội dung trang</p>
          <MapBoundary>
            <Broken />
          </MapBoundary>
        </div>,
      );
    } finally {
      console.error = consoleError;
    }
    expect(screen.getByText('Nội dung trang')).toBeTruthy();
  });
});

describe('ParkMapHost mở và đóng màn bản đồ (T034)', () => {
  const openMap = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Mở bản đồ' }), { detail: 1 });
    return screen.findByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });
  };

  it('chạm bong bóng mở màn bản đồ (nạp lazy), bong bóng ẩn trong lúc mở', async () => {
    await act(async () => writeLanguagePreference('vi'));
    render(<ParkMapHost pathname="/" />);
    await openMap();
    expect(screen.queryByRole('button', { name: 'Mở bản đồ' })).toBeNull();
  });

  it('nút Back (popstate) đóng bản đồ, giữ đường dẫn và trả focus về bong bóng', async () => {
    await act(async () => writeLanguagePreference('vi'));
    render(<ParkMapHost pathname="/trip" />);
    const href = window.location.href;
    await openMap();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(window.location.href).toBe(href);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mở bản đồ' })));
  });

  it('nút Đóng đóng bản đồ', async () => {
    await act(async () => writeLanguagePreference('vi'));
    render(<ParkMapHost pathname="/" />);
    await openMap();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng bản đồ' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Mở bản đồ' })).toBeTruthy();
  });
});

describe('ParkMapHost — lượt ghé M02, chấm báo và sóng 1 lần (T036; BR-MAP-03, BR-MAP-04, SC-MAP-003)', () => {
  const SESSION = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const HANDOFF = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
  const CAVE = '9e7d1a73-50a9-4fc9-9125-880c7700a29c';
  const TREE = '76239a4b-bd7d-4669-8c40-636b7a638a84';

  const startSession = (status: 'DANG_DIEN_RA' | 'HOAN_TAT' = 'DANG_DIEN_RA') =>
    act(async () => {
      await playSessionsTable.add({
        sessionId: SESSION,
        sourceHandoffId: HANDOFF,
        routeId: 'R1',
        contentVersion: 1,
        journeyCheckpoints: [],
        status,
        startedAt: '2026-12-13T01:00:00.000Z',
        ...(status === 'DANG_DIEN_RA' ? {} : { endedAt: '2026-12-13T05:00:00.000Z' }),
      });
    });
  const visit = (checkpointId: string, qrIdentifier: string) =>
    act(async () => {
      await checkpointVisitsTable.put({ sessionId: SESSION, checkpointId, qrIdentifier, checkedInAt: '2026-12-13T02:00:00.000Z' });
    });
  const badge = () => screen.queryByRole('button', { name: 'Mở bản đồ' })?.querySelector('[data-map-badge]') ?? null;
  const open = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Mở bản đồ' }), { detail: 1 });
    await waitFor(() => {
      const dialog = screen.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });
      expect(dialog.getAttribute('aria-busy')).toBeNull();
    });
  };
  const close = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Đóng bản đồ' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  };
  const point = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, `) });

  it('QR đầu tiên của điểm A: chấm báo → mở bản đồ A sáng + sóng, hết chấm báo; QR #2 của A không bật lại', async () => {
    await act(async () => writeLanguagePreference('vi'));
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await screen.findByRole('button', { name: 'Mở bản đồ' });
    expect(badge()).toBeNull();
    await visit(CAVE, 'QR-CAVE-1');
    await waitFor(() => expect(badge()).not.toBeNull());
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBe('true');
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).not.toBeNull();
    await close();
    expect(badge()).toBeNull();
    // QR #2 cùng điểm dừng: M02 giữ một CheckpointVisit cho (sessionId, checkpointId)
    await visit(CAVE, 'QR-CAVE-1');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(badge()).toBeNull();
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBe('true');
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).toBeNull();
  });

  it('quét liên tiếp 2 điểm mới trước khi mở: cả hai cùng chạy sóng một lần', async () => {
    await act(async () => writeLanguagePreference('vi'));
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await visit(CAVE, 'Q1');
    await visit(TREE, 'Q2');
    await waitFor(() => expect(badge()).not.toBeNull());
    await open();
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).not.toBeNull();
    expect(point('Cây Chò ngàn năm').querySelector('[data-pulse-ring]')).not.toBeNull();
    await close();
    await open();
    expect(point('Cây Chò ngàn năm').querySelector('[data-pulse-ring]')).toBeNull();
  });

  it('không có phiên đang chạy (phiên đã kết thúc) thì không điểm nào sáng, không chấm báo', async () => {
    await act(async () => writeLanguagePreference('vi'));
    await startSession('HOAN_TAT');
    await visit(CAVE, 'Q1');
    render(<ParkMapHost pathname="/" />);
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBeUndefined();
    expect(badge()).toBeNull();
  });

  it('khách tự do quét QR (không theo tuyến) vẫn bật chấm báo, sáng huy hiệu và chạy sóng 1 lần (OD-MAP-18)', async () => {
    await act(async () => writeLanguagePreference('vi'));
    render(<ParkMapHost pathname="/" />);
    await screen.findByRole('button', { name: 'Mở bản đồ' });
    expect(badge()).toBeNull();
    act(() => void recordMapFreeScan(CAVE));
    await waitFor(() => expect(badge()).not.toBeNull());
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBe('true');
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).not.toBeNull();
    await close();
    expect(badge()).toBeNull();
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBe('true');
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).toBeNull();
  });

  it('quét lại điểm đã ghi nhận: không chấm báo, mở bản đồ chạy lại sóng đúng một lần (OD-MAP-21)', async () => {
    await act(async () => writeLanguagePreference('vi'));
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await visit(CAVE, 'QR-CAVE-1');
    await waitFor(() => expect(badge()).not.toBeNull());
    await open();
    await close();
    act(() => requestMapReplay(CAVE));
    expect(badge()).toBeNull();
    await open();
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).not.toBeNull();
    await close();
    await open();
    expect(point('Động Người Xưa').querySelector('[data-pulse-ring]')).toBeNull();
  });

  it('điểm ngoài tuyến quét trong chuyến: chấm báo, sáng và sóng như điểm trong tuyến; của phiên khác thì không (OD-MAP-22)', async () => {
    await act(async () => writeLanguagePreference('vi'));
    recordMapTripScan('phien-cu', CAVE);
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await screen.findByRole('button', { name: 'Mở bản đồ' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(badge()).toBeNull();
    act(() => void recordMapTripScan(SESSION, TREE));
    await waitFor(() => expect(badge()).not.toBeNull());
    await open();
    expect(point('Cây Chò ngàn năm').dataset['visited']).toBe('true');
    expect(point('Cây Chò ngàn năm').querySelector('[data-pulse-ring]')).not.toBeNull();
    expect(point('Động Người Xưa').dataset['visited']).toBeUndefined();
  });

  it('điểm quét tự do trước chuyến sáng sẵn khi bắt đầu chuyến, không chấm báo; kết thúc chuyến cũng không bật lại (A7)', async () => {
    await act(async () => writeLanguagePreference('vi'));
    recordMapFreeScan(CAVE);
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await waitFor(() => expect(badge()).toBeNull());
    await open();
    expect(point('Động Người Xưa').dataset['visited']).toBe('true');
    await close();
    await act(async () => void (await playSessionsTable.update(SESSION, { status: 'HOAN_TAT', endedAt: '2026-12-13T05:00:00.000Z' })));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(badge()).toBeNull();
  });

  it('mở lại web: chỉ điểm quét gần nhất nổi bật, quét điểm khác thì chuyển; điểm không còn sáng thì không chú thích (OD-MAP-23)', async () => {
    await act(async () => writeLanguagePreference('vi'));
    recordMapFreeScan(CAVE);
    recordMapFreeScan(TREE);
    recordMapLastScan(TREE);
    render(<ParkMapHost pathname="/" />);
    await open();
    const latest = () => [...document.querySelectorAll('[data-latest]')].map((element) => element.getAttribute('aria-label')?.split(',')[0]);
    expect(latest()).toEqual(['Cây Chò ngàn năm']);
    act(() => recordMapLastScan(CAVE));
    expect(latest()).toEqual(['Động Người Xưa']);
    act(() => recordMapLastScan('b0519e7e-a67d-4761-bc25-7f33f588d2f6'));
    expect(latest()).toEqual([]);
  });

  it('mã điểm lạ (không có trong danh sách tĩnh) không sáng, không chấm báo, cảnh báo ở bản build thử', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await act(async () => writeLanguagePreference('vi'));
    await startSession();
    render(<ParkMapHost pathname="/trip" />);
    await visit('ma-la-khong-co', 'Q9');
    await waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining('ma-la-khong-co')));
    expect(badge()).toBeNull();
    warn.mockRestore();
  });
});

describe('MapOverlayShell — khung màn bản đồ lúc chunk `map` đang nạp', () => {
  it('hiện ngay tiêu đề và nút Đóng (focus), đánh dấu đang nạp; Đóng gọi onClose', () => {
    const onClose = vi.fn();
    render(<MapOverlayShell messages={mapMessages('vi')} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });
    expect(dialog.getAttribute('aria-busy')).toBe('true');
    const close = screen.getByRole('button', { name: 'Đóng bản đồ' });
    expect(document.activeElement).toBe(close);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
