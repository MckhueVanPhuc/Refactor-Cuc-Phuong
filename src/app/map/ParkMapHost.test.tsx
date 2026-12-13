// FR-MAP-001 / US-MAP-01.6: bong bóng ẩn ở /admin, /scan và khi có nguồn giữ ẩn; lỗi bản đồ không làm vỡ trang
// (specs/015-park-map tasks T022).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeLanguagePreference } from '../../modules/m01/storage/languageWriter';
import { holdMapHidden } from '../../shared/map/index';
import { resetMapHiddenForTest } from '../../shared/map/visibility';
import { MapBoundary } from './MapBoundary';
import { ParkMapHost } from './ParkMapHost';

// MapLibre cần WebGL: màn bản đồ dùng canvas giả
vi.mock('./MapCanvas', () => ({ MapCanvas: () => <div data-testid="map-canvas" /> }));

afterEach(() => {
  resetMapHiddenForTest();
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
