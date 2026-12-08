import { describe, expect, it } from 'vitest';
import { fitElementToSingleLine } from './useFitSingleLine';

function mockMeasuredBox(el: HTMLElement, clientWidth: number, fullScrollWidth: number, minScaleClamp = 0.5) {
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => clientWidth });
  Object.defineProperty(el, 'scrollWidth', {
    configurable: true,
    get: () => {
      const scale = Number(el.style.getPropertyValue('--fit-scale') || '1');
      return Math.round(fullScrollWidth * Math.max(minScaleClamp, scale));
    },
  });
}

describe('fitElementToSingleLine', () => {
  it('giữ --fit-scale = 1 khi tên tuyến đã vừa trên 1 dòng', () => {
    const el = document.createElement('h1');
    mockMeasuredBox(el, 335, 280);
    fitElementToSingleLine(el);
    expect(el.style.getPropertyValue('--fit-scale')).toBe('1');
    expect(el.dataset['fitWrap']).toBeUndefined();
  });

  it('tự giảm --fit-scale vừa đủ để tên tuyến dài nằm gọn trên 1 dòng', () => {
    const el = document.createElement('h1');
    // "Through the Forest to a Muong Village" (~487 px ở 28 px trên khung 335 px → scale ~0.688)
    mockMeasuredBox(el, 335, 487);
    fitElementToSingleLine(el);
    const scale = Number(el.style.getPropertyValue('--fit-scale'));
    expect(scale).toBeGreaterThan(0.65);
    expect(scale).toBeLessThanOrEqual(0.69);
    expect(el.scrollWidth).toBeLessThanOrEqual(335);
    expect(el.dataset['fitWrap']).toBeUndefined();
  });

  it('bật data-fit-wrap khi chạm cỡ sàn mà chữ vẫn dài hơn khung', () => {
    const el = document.createElement('h1');
    mockMeasuredBox(el, 200, 900, 0.5);
    fitElementToSingleLine(el);
    expect(el.dataset['fitWrap']).toBe('true');
  });
});
