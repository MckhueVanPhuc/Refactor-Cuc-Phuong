// US-MAP-01, FR-MAP-002…004, SC-MAP-002, OD-MAP-12: kéo thả hút mép, mờ nhẹ tại chỗ sau 3 s, 1 chạm mở ngay, bàn phím
// (specs/015-park-map refactor R07).
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFabPosition } from '../../shared/map/index';
import { DRAG_THRESHOLD, IDLE_DELAY_MS, MapBubble } from './MapBubble';

// Vùng kéo 400 × 600 tại (0, 100); bong bóng 48 × 48 (jsdom không tính layout)
function stubLayout() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const rect = this.tagName === 'BUTTON' ? { left: 0, top: 0, width: 48, height: 48 } : { left: 0, top: 100, width: 400, height: 600 };
    return { ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top, toJSON: () => rect } as DOMRect;
  });
}

const tap = (button: HTMLElement, x = 380, y = 300) => {
  fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientX: x, clientY: y });
  fireEvent.pointerUp(button, { pointerId: 1, button: 0, clientX: x + 2, clientY: y + 1 });
  fireEvent.click(button, { detail: 1 });
};

const drag = (button: HTMLElement, from: [number, number], to: [number, number]) => {
  fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientX: from[0], clientY: from[1] });
  fireEvent.pointerMove(button, { pointerId: 1, clientX: (from[0] + to[0]) / 2, clientY: (from[1] + to[1]) / 2 });
  fireEvent.pointerMove(button, { pointerId: 1, clientX: to[0], clientY: to[1] });
  fireEvent.pointerUp(button, { pointerId: 1, button: 0, clientX: to[0], clientY: to[1] });
  fireEvent.click(button, { detail: 1 });
};

beforeEach(() => {
  vi.useFakeTimers();
  stubLayout();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

const renderBubble = (props: Partial<Parameters<typeof MapBubble>[0]> = {}) => {
  const onOpen = vi.fn();
  render(<MapBubble label="Mở bản đồ" badge={false} onOpen={onOpen} {...props} />);
  return { onOpen, button: screen.getByRole('button', { name: props.label ?? 'Mở bản đồ' }) };
};

const idleAfterWait = () => act(() => vi.advanceTimersByTime(IDLE_DELAY_MS));

describe('MapBubble', () => {
  it('có nhãn đọc theo ngôn ngữ', () => {
    renderBubble({ label: 'Open map' });
    expect(screen.getByRole('button', { name: 'Open map' })).toBeTruthy();
  });

  it('đang hiện đầy đủ: một chạm mở bản đồ', () => {
    const { onOpen, button } = renderBubble();
    tap(button);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('sau 3 s không tương tác thì mờ nhẹ tại chỗ (không núp nửa mép)', () => {
    const { button } = renderBubble();
    act(() => vi.advanceTimersByTime(IDLE_DELAY_MS - 1));
    expect(button.dataset['idle']).toBeUndefined();
    act(() => vi.advanceTimersByTime(1));
    expect(button.dataset['idle']).toBe('true');
  });

  it('đang mờ tại chỗ: 1 chạm làm sáng rõ và mở thẳng bản đồ (OD-MAP-12)', () => {
    const { onOpen, button } = renderBubble();
    idleAfterWait();
    expect(button.dataset['idle']).toBe('true');
    tap(button);
    expect(button.dataset['idle']).toBeUndefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('kéo từ trạng thái mờ rồi thả: sáng rõ lúc kéo, sau 3 s lại mờ', () => {
    const { onOpen, button } = renderBubble();
    idleAfterWait();
    drag(button, [380, 300], [340, 320]);
    expect(onOpen).not.toHaveBeenCalled();
    expect(button.dataset['idle']).toBeUndefined();
    idleAfterWait();
    expect(button.dataset['idle']).toBe('true');
  });

  it(`kéo quá ${DRAG_THRESHOLD} px là kéo, không mở; thả bên trái thì hút mép trái và lưu vị trí`, () => {
    const { onOpen, button } = renderBubble();
    drag(button, [380, 300], [60, 400]);
    expect(onOpen).not.toHaveBeenCalled();
    expect(button.dataset['side']).toBe('left');
    const saved = readFabPosition();
    expect(saved.side).toBe('left');
    // tâm 400 px trong vùng bắt đầu ở 100 px, khoảng trống 600 − 48 = 552 px → (400 − 100 − 24) / 552
    expect(saved.yRatio).toBeCloseTo(276 / 552, 3);
  });

  it('thả ở nửa phải thì hút mép phải', () => {
    const { button } = renderBubble();
    drag(button, [60, 300], [300, 300]);
    expect(button.dataset['side']).toBe('right');
  });

  it('di chuyển dưới ngưỡng vẫn là chạm', () => {
    const { onOpen, button } = renderBubble();
    fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientX: 300, clientY: 300 });
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 300 + DRAG_THRESHOLD - 3, clientY: 302 });
    fireEvent.pointerUp(button, { pointerId: 1, button: 0, clientX: 300 + DRAG_THRESHOLD - 3, clientY: 302 });
    fireEvent.click(button, { detail: 1 });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('kéo từ lúc mờ: sáng rõ và đi theo tay ngay', () => {
    const { button } = renderBubble();
    idleAfterWait();
    fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientX: 390, clientY: 300 });
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 340, clientY: 320 });
    expect(button.dataset['idle']).toBeUndefined();
    expect(button.dataset['dragging']).toBe('true');
  });

  it('nhớ vị trí đã lưu khi dựng lại', () => {
    const { button } = renderBubble();
    drag(button, [380, 300], [40, 200]);
    expect(button.dataset['side']).toBe('left');
  });

  it('Enter/Space (click từ bàn phím) mở bản đồ kể cả khi đang mờ', () => {
    const { onOpen, button } = renderBubble();
    idleAfterWait();
    fireEvent.click(button, { detail: 0 });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('chấm báo chỉ hiện khi có điểm mới chưa xem', () => {
    const { button } = renderBubble({ badge: true });
    expect(button.querySelector('[data-map-badge]')).not.toBeNull();
  });

  it('không có chấm báo khi không có điểm mới', () => {
    const { button } = renderBubble();
    expect(button.querySelector('[data-map-badge]')).toBeNull();
  });
});
