// OD-MAP-20: ảnh điểm dừng lưu trên máy nên mở lại trang hay mất sóng vẫn có ảnh; chỉ tải ảnh mới hoặc đã đổi.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SourceClient } from '../../modules/m01/api/sourceClient';
import type { LookupOutcome } from '../../modules/m02/api/lookupClient';
import { checkpointOfMapQr, mapQrIndexSavedAt } from '../../shared/map/index';
import {
  getCheckpointPhotos,
  loadPhotoRefs,
  refreshCheckpointPhotos,
  resetCheckpointPhotosForTest,
  warmUpCheckpointPhotos,
  type PhotoDeps,
} from './checkpointPhotos';

vi.mock('./shrinkPhoto', () => ({ shrinkPhoto: async (blob: Blob) => blob }));

const CAVE = '9e7d1a73-50a9-4fc9-9125-880c7700a29c';
const LAKE = 'b0519e7e-a67d-4761-bc25-7f33f588d2f6';

function fakeDeps() {
  const images: Record<string, string[]> = { [CAVE]: ['cave-1.jpg', 'cave-2.jpg'] };
  let lakeOutcome: LookupOutcome = { kind: 'VALID', content: { staticImages: ['lake-1.jpg'] } } as unknown as LookupOutcome;
  const deps = {
    source: {
      fetchCatalog: vi.fn(async () => ({ kind: 'OK', value: [{ routeId: 'R1' }] })),
      fetchActiveSnapshot: vi.fn(async () => ({
        kind: 'OK',
        value: {
          checkpoints: [
            { checkpointId: CAVE, qrIdentifiers: ['Q-CAVE'], offlineResources: [{ qrIdentifier: 'Q-CAVE', staticImages: images[CAVE]! }] },
            { checkpointId: LAKE, qrIdentifiers: ['Q-LAKE'] },
          ],
        },
      })),
    } as unknown as SourceClient,
    lookup: { lookup: vi.fn(async () => lakeOutcome) },
    mediaUrl: { signedUrls: vi.fn(async (refs: readonly string[]) => new Map(refs.map((ref) => [ref, `https://signed/${ref}`]))) },
    fetchImage: vi.fn(async (url: string): Promise<Blob | null> => new Blob([url], { type: 'image/jpeg' })),
  } satisfies PhotoDeps;
  return { deps, images, setLake: (outcome: LookupOutcome) => (lakeOutcome = outcome) };
}

let stored: Map<string, Response>;
let online = true;
/** Tải lại trang: RAM mất, ảnh đã lưu và localStorage còn. */
const reloadPage = () => resetCheckpointPhotosForTest();

beforeEach(() => {
  stored = new Map();
  online = true;
  localStorage.clear();
  reloadPage();
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (key: string) => stored.get(key)?.clone(),
      put: async (key: string, response: Response) => void stored.set(key, response),
      delete: async (key: string) => stored.delete(key),
    }),
  });
  let next = 0;
  URL.createObjectURL = () => `blob:${next++}`;
});

describe('ảnh điểm dừng', () => {
  it('lấy đường dẫn ảnh từ snapshot và tra cứu QR, kèm bảng mã QR → điểm dừng', async () => {
    const { deps } = fakeDeps();
    const loaded = await loadPhotoRefs(deps);
    expect(loaded?.refs.get(CAVE)).toEqual(['cave-1.jpg', 'cave-2.jpg']);
    expect(loaded?.refs.get(LAKE)).toEqual(['lake-1.jpg']);
    expect(loaded).toMatchObject({ complete: true, qrPoints: { 'Q-CAVE': CAVE, 'Q-LAKE': LAKE } });
  });

  it('mở có mạng rồi tải lại khi mất mạng: đủ ảnh đại diện, không request nào', async () => {
    const first = fakeDeps();
    await refreshCheckpointPhotos(first.deps);
    expect([...getCheckpointPhotos().pins.keys()].sort()).toEqual([CAVE, LAKE].sort());
    expect(getCheckpointPhotos().gallery.get(CAVE)).toHaveLength(2);
    // Chỉ tải một ảnh cho mỗi điểm
    expect(first.deps.fetchImage).toHaveBeenCalledTimes(2);

    reloadPage();
    online = false;
    const offline = fakeDeps();
    await refreshCheckpointPhotos(offline.deps);
    expect(getCheckpointPhotos().pins.size).toBe(2);
    expect(getCheckpointPhotos().loading).toBe(false);
    expect(offline.deps.source.fetchCatalog).not.toHaveBeenCalled();
    expect(checkpointOfMapQr('Q-LAKE')).toBe(LAKE);
    expect(checkpointOfMapQr('constructor')).toBeNull();
  });

  it('tải lại có mạng: ảnh đã lưu có trước khi nguồn trả lời, chỉ tải ảnh đã đổi', async () => {
    await refreshCheckpointPhotos(fakeDeps().deps);
    reloadPage();
    const { deps, images } = fakeDeps();
    images[CAVE] = ['cave-new.jpg'];
    let pinsWhenAsked = 0;
    vi.mocked(deps.source.fetchCatalog).mockImplementation(async () => {
      pinsWhenAsked = getCheckpointPhotos().pins.size;
      return { kind: 'OK', value: [{ routeId: 'R1' }] } as never;
    });
    await refreshCheckpointPhotos(deps);
    expect(pinsWhenAsked).toBe(2);
    expect(deps.fetchImage.mock.calls).toEqual([['https://signed/cave-new.jpg']]);
  });

  it('điểm hết ảnh ở M03 thì bỏ ảnh đã lưu; lỗi nguồn hoặc tạm đóng thì giữ', async () => {
    await refreshCheckpointPhotos(fakeDeps().deps);
    for (const outcome of [{ kind: 'SOURCE_ERROR' }, { kind: 'TEMPORARILY_CLOSED', closedScope: 'CHECKPOINT' }] as LookupOutcome[]) {
      reloadPage();
      const kept = fakeDeps();
      kept.setLake(outcome);
      await refreshCheckpointPhotos(kept.deps);
      expect(getCheckpointPhotos().pins.has(LAKE)).toBe(true);
    }
    // Danh mục rỗng không có nghĩa là mọi điểm hết ảnh
    reloadPage();
    const empty = fakeDeps();
    vi.mocked(empty.deps.source.fetchCatalog).mockResolvedValue({ kind: 'OK', value: [] });
    await refreshCheckpointPhotos(empty.deps);
    expect(getCheckpointPhotos().pins.size).toBe(2);
    reloadPage();
    const removed = fakeDeps();
    removed.setLake({ kind: 'INVALID' });
    await refreshCheckpointPhotos(removed.deps);
    expect(getCheckpointPhotos().pins.has(LAKE)).toBe(false);
  });

  it('trình duyệt không có Cache Storage: hiện ảnh trực tiếp, không tải riêng', async () => {
    vi.stubGlobal('caches', undefined);
    const { deps } = fakeDeps();
    await refreshCheckpointPhotos(deps);
    expect(getCheckpointPhotos().pins.get(CAVE)).toBe('https://signed/cave-1.jpg');
    expect(deps.fetchImage).not.toHaveBeenCalled();
  });

  it('tải sẵn: một lần mỗi ngày khi đã đủ ảnh; còn thiếu ảnh thì lần sau chạy lại', async () => {
    const broken = fakeDeps();
    broken.deps.fetchImage.mockResolvedValue(null);
    await warmUpCheckpointPhotos(broken.deps);
    expect(mapQrIndexSavedAt()).toBe(0);

    reloadPage();
    await warmUpCheckpointPhotos(fakeDeps().deps);
    expect(mapQrIndexSavedAt()).toBeGreaterThan(0);

    reloadPage();
    const again = fakeDeps();
    await warmUpCheckpointPhotos(again.deps);
    expect(again.deps.source.fetchCatalog).not.toHaveBeenCalled();
  });
});
