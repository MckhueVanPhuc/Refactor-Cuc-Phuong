// Kiểm tra lấy ảnh QR của từng checkpoint (OFFLINE_REQUIRED từ snapshot, ONLINE_AVAILABLE qua lookupClient) và ký URL.
import { describe, expect, it, vi } from 'vitest';
import type { M01Services } from '../../modules/m01/api/services';
import type { LookupClient } from '../../modules/m02/api/lookupClient';
import type { MediaUrlClient } from '../../modules/m02/api/mediaUrl';
import { loadCheckpointQrPhotos } from './useCheckpointQrPhotos';

describe('loadCheckpointQrPhotos', () => {
  it('lấy ảnh từ offlineResources của snapshot và từ lookupClient cho điểm online, rồi ký URL một lượt', async () => {
    const source = {
      fetchCatalog: vi.fn().mockResolvedValue({ kind: 'OK', value: [{ routeId: 'R1' }] }),
      fetchActiveSnapshot: vi.fn().mockResolvedValue({
        kind: 'OK',
        value: {
          routeId: 'R1',
          checkpoints: [
            {
              checkpointId: 'CP_OFF',
              connectivityMode: 'OFFLINE_REQUIRED',
              qrIdentifiers: ['QR_OFF_1'],
              offlineResources: [{ qrIdentifier: 'QR_OFF_1', staticImages: ['img/off-1.jpg', 'img/off-2.jpg'] }],
            },
            {
              checkpointId: 'CP_ON',
              connectivityMode: 'ONLINE_AVAILABLE',
              qrIdentifiers: ['QR_ON_1'],
            },
          ],
        },
      }),
    } as unknown as M01Services['source'];

    const lookup: LookupClient = {
      lookup: vi.fn().mockResolvedValue({
        kind: 'VALID',
        content: { staticImages: ['img/on-1.jpg'] },
      }),
    };

    const mediaUrl: MediaUrlClient = {
      signedUrls: vi.fn().mockResolvedValue(
        new Map([
          ['img/off-1.jpg', 'https://signed/off-1.jpg'],
          ['img/off-2.jpg', 'https://signed/off-2.jpg'],
          ['img/on-1.jpg', 'https://signed/on-1.jpg'],
        ]),
      ),
    };

    const photos = await loadCheckpointQrPhotos({ source, lookup, mediaUrl });
    expect(photos.get('CP_OFF')).toEqual(['https://signed/off-1.jpg', 'https://signed/off-2.jpg']);
    expect(photos.get('CP_ON')).toEqual(['https://signed/on-1.jpg']);
    expect(mediaUrl.signedUrls).toHaveBeenCalledTimes(1);
  });
});
