// Nhạc im trong chuyến đi (BR-M02-027 v3.9, SC-M02-020; CHG-UX-2026-12-26-01).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const release = vi.fn();
const hold = vi.fn((_reason: string) => release);
vi.mock('../../../shared/music/index', () => ({ holdMusicPause: (reason: string) => hold(reason) }));

import { playSessionsTable } from '../storage/tables';
import type { PlaySessionRow } from '../storage/rows';
import { startQuietTrip } from './quietTrip';

const session = (status: string) => ({ sessionId: 'S1', sourceHandoffId: 'H1', status }) as unknown as PlaySessionRow;
let stop: () => void = () => {};

beforeEach(async () => {
  await playSessionsTable.clear();
  hold.mockClear();
  release.mockClear();
});
afterEach(() => stop());

describe('startQuietTrip', () => {
  it('có chuyến đang chạy → giữ nhạc im một lần; chuyến kết thúc → thả', async () => {
    stop = startQuietTrip();
    await playSessionsTable.put(session('DANG_DIEN_RA'));
    await vi.waitFor(() => expect(hold).toHaveBeenCalledWith('trip'));
    expect(hold).toHaveBeenCalledTimes(1);
    expect(release).not.toHaveBeenCalled();

    await playSessionsTable.put(session('HOAN_TAT'));
    await vi.waitFor(() => expect(release).toHaveBeenCalledTimes(1));
  });

  it('mở app khi chuyến đang chạy sẵn → im ngay', async () => {
    await playSessionsTable.put(session('DANG_DIEN_RA'));
    stop = startQuietTrip();
    await vi.waitFor(() => expect(hold).toHaveBeenCalledWith('trip'));
  });
});
