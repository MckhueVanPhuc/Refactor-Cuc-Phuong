// Research R-02 / SC-MAP-001: tải `/assets/map/cuc-phuong.pmtiles` một lần vào RAM rồi phục vụ mọi tile từ bộ nhớ,
// tránh range request (206) với Workbox precache (specs/015-park-map tasks T043).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ensurePmtilesProtocol, PMTILES_URL, resetPmtilesForTest } from './pmtilesSource';

const archive = readFileSync('assets/map/cuc-phuong.pmtiles');
const okResponse = () => new Response(new Uint8Array(archive), { status: 200 });

afterEach(() => resetPmtilesForTest());

describe('ensurePmtilesProtocol', () => {
  it('tải file đúng một lần và đăng ký protocol pmtiles một lần dù gọi nhiều lần', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const addProtocol = vi.fn();
    await Promise.all([ensurePmtilesProtocol(addProtocol, fetchImpl), ensurePmtilesProtocol(addProtocol, fetchImpl)]);
    await ensurePmtilesProtocol(addProtocol, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(PMTILES_URL);
    expect(addProtocol).toHaveBeenCalledTimes(1);
    expect(addProtocol.mock.calls[0]?.[0]).toBe('pmtiles');
  });

  it('tile đọc từ bộ nhớ theo URL trong style.json, không gọi mạng thêm', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const addProtocol = vi.fn();
    await ensurePmtilesProtocol(addProtocol, fetchImpl);
    const handler = addProtocol.mock.calls[0]?.[1] as (p: { url: string; type: string }, c: AbortController) => Promise<{ data: unknown }>;
    const style = JSON.parse(readFileSync('assets/map/style.json', 'utf8')) as { sources: { protomaps: { url: string } } };
    const tileJson = (await handler({ url: style.sources.protomaps.url, type: 'json' }, new AbortController())).data as { tiles: string[]; minzoom: number; maxzoom: number };
    expect(tileJson.minzoom).toBe(10);
    expect(tileJson.maxzoom).toBe(15);
    // tile z12 chứa Bống (20.348, 105.598)
    const url = tileJson.tiles[0]!.replace('{z}', '12').replace('{x}', '3249').replace('{y}', '1811');
    const tile = (await handler({ url, type: 'arrayBuffer' }, new AbortController())).data as Uint8Array;
    expect(tile.byteLength).toBeGreaterThan(0);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('tải lỗi thì báo lỗi và lần sau thử lại được', async () => {
    const addProtocol = vi.fn();
    await expect(ensurePmtilesProtocol(addProtocol, vi.fn(async () => new Response('', { status: 404 })))).rejects.toThrow();
    await expect(ensurePmtilesProtocol(addProtocol, vi.fn(async () => Promise.reject(new TypeError('offline'))))).rejects.toThrow();
    const fetchImpl = vi.fn(async () => okResponse());
    await ensurePmtilesProtocol(addProtocol, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(addProtocol).toHaveBeenCalledTimes(1);
  });
});
