// FR-MAP-001 / US-MAP-01.6: bong bóng ẩn khi có hộp thoại, camera quét, INTRO của Mila, màn chọn ngôn ngữ lần đầu,
// và ở /admin, /scan (specs/015-park-map tasks T012).
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { holdMapHidden, isMapHidden, isMapRouteAllowed, resetMapHiddenForTest, useMapHidden } from './visibility';

afterEach(() => resetMapHiddenForTest());

describe('holdMapHidden', () => {
  it('ẩn khi một nguồn giữ và hiện lại khi nhả', () => {
    expect(isMapHidden()).toBe(false);
    const release = holdMapHidden('dialog');
    expect(isMapHidden()).toBe(true);
    release();
    expect(isMapHidden()).toBe(false);
  });

  it('đếm tham chiếu: nhả một nguồn không hiện lại khi nguồn khác còn giữ', () => {
    const dialog = holdMapHidden('dialog');
    const scanner = holdMapHidden('scanner');
    const intro = holdMapHidden('mascotIntro');
    const gate = holdMapHidden('languageGate');
    dialog();
    scanner();
    intro();
    expect(isMapHidden()).toBe(true);
    gate();
    expect(isMapHidden()).toBe(false);
  });

  it('hai hộp thoại cùng mở: đóng một cái bong bóng vẫn ẩn', () => {
    const first = holdMapHidden('dialog');
    const second = holdMapHidden('dialog');
    first();
    expect(isMapHidden()).toBe(true);
    second();
    expect(isMapHidden()).toBe(false);
  });

  it('gọi hàm nhả nhiều lần chỉ tính một', () => {
    const first = holdMapHidden('dialog');
    const second = holdMapHidden('dialog');
    first();
    first();
    expect(isMapHidden()).toBe(true);
    second();
    expect(isMapHidden()).toBe(false);
  });

  it('useMapHidden cập nhật khi nguồn giữ/nhả', () => {
    const { result } = renderHook(() => useMapHidden());
    expect(result.current).toBe(false);
    let release = () => {};
    act(() => {
      release = holdMapHidden('scanner');
    });
    expect(result.current).toBe(true);
    act(() => release());
    expect(result.current).toBe(false);
  });
});

describe('isMapRouteAllowed', () => {
  it('chặn /admin, /admin/* và /scan', () => {
    expect(isMapRouteAllowed('/admin')).toBe(false);
    expect(isMapRouteAllowed('/admin/checkpoints/abc')).toBe(false);
    expect(isMapRouteAllowed('/scan')).toBe(false);
    expect(isMapRouteAllowed('/scan/')).toBe(false);
  });

  it('cho phép màn du khách M01/M02', () => {
    for (const path of ['/', '/routes/abc', '/recommend', '/settings', '/trip', '/q/XYZ', '/end']) {
      expect(isMapRouteAllowed(path)).toBe(true);
    }
  });

  it('không nhầm đường dẫn chỉ bắt đầu bằng chữ admin/scan', () => {
    expect(isMapRouteAllowed('/administrator')).toBe(true);
    expect(isMapRouteAllowed('/scanner-help')).toBe(true);
  });
});
