// Phạm vi nhạc nền theo màn (SC-M01-012, SC-M02-020; CHG-UX-2026-12-26-01).
import { describe, expect, it } from 'vitest';
import { isMusicPath } from './musicScope';

describe('isMusicPath', () => {
  it.each(['/', '/recommend', '/recommend/results', '/routes/abc', '/offline', '/trip/end', '/quiz'])('%s có nhạc', (path) => {
    expect(isMusicPath(path)).toBe(true);
  });

  it.each(['/trip', '/trip/', '/trip/qr/Q1', '/scan', '/q/Q1', '/admin', '/admin/routes'])('%s im lặng', (path) => {
    expect(isMusicPath(path)).toBe(false);
  });
});
