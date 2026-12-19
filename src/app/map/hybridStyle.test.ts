// Bộ chọn style Hybrid 2 tầng (spec-Map OD-MAP-24, SC-MAP-001): offline 0 request ngoài, online nạp OpenFreeMap liberty
// và tự fallback sang PMTiles Cúc Phương khi lỗi, sai định dạng hoặc quá giờ.
import { describe, expect, it, vi } from 'vitest';
import { buildOfflineStyle, ONLINE_STYLE_URL, resolveInitialMapStyle } from './hybridStyle';

const FAKE_LIBERTY = {
  version: 8,
  name: 'Liberty',
  sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [{ id: 'background', type: 'background' }],
};

describe('buildOfflineStyle', () => {
  it('giữ 0 URL ngoài, giữ template glyphs nguyên vẹn và có lớp landcover + pois', () => {
    const style = buildOfflineStyle('https://cpq.example');
    expect(style.glyphs).toBe('https://cpq.example/assets/map/glyphs/{fontstack}/{range}.pbf');
    const serialized = JSON.stringify(style);
    expect(serialized).not.toMatch(/https?:\/\/(?!cpq\.example)/);
    const layerIds = style.layers.map((layer) => layer.id);
    expect(layerIds).toContain('landcover-forest');
    expect(layerIds).toContain('pois-label');
  });
});

describe('resolveInitialMapStyle', () => {
  it('offline: trả về offline style ngay lập tức và KHÔNG gọi fetch (SC-MAP-001)', async () => {
    const fetchImpl = vi.fn();
    const result = await resolveInitialMapStyle({ isOnline: false, fetchImpl, origin: 'https://cpq.example' });
    expect(result.mode).toBe('offline');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('online + OpenFreeMap trả style hợp lệ: dùng chế độ online', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(FAKE_LIBERTY), { status: 200 }));
    const result = await resolveInitialMapStyle({ isOnline: true, fetchImpl });
    expect(fetchImpl).toHaveBeenCalledWith(ONLINE_STYLE_URL, expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(result.mode).toBe('online');
    expect(result.style).toEqual(FAKE_LIBERTY);
  });

  it('online nhưng máy chủ lỗi HTTP 503 hoặc mất mạng: tự fallback về offline Cúc Phương', async () => {
    const error503 = await resolveInitialMapStyle({
      isOnline: true,
      fetchImpl: vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 })),
      origin: 'https://cpq.example',
    });
    expect(error503.mode).toBe('offline');

    const networkErr = await resolveInitialMapStyle({
      isOnline: true,
      fetchImpl: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
      origin: 'https://cpq.example',
    });
    expect(networkErr.mode).toBe('offline');
  });

  it('online nhưng dữ liệu trả về không phải MapLibre style v8: tự fallback về offline', async () => {
    const badJson = await resolveInitialMapStyle({
      isOnline: true,
      fetchImpl: vi.fn().mockResolvedValue(new Response(JSON.stringify({ hello: 'world' }), { status: 200 })),
      origin: 'https://cpq.example',
    });
    expect(badJson.mode).toBe('offline');
  });

  it('online nhưng quá thời gian chờ (timeout): hủy request và fallback về offline', async () => {
    let aborted = false;
    const slowFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            aborted = true;
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );
    const result = await resolveInitialMapStyle({
      isOnline: true,
      fetchImpl: slowFetch,
      timeoutMs: 20,
      origin: 'https://cpq.example',
    });
    expect(aborted).toBe(true);
    expect(result.mode).toBe('offline');
  });
});
