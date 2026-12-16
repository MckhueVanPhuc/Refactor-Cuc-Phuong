// Tải ảnh QR thực tế của từng checkpoint từ nguồn công khai M01/M02 (chỉ đọc, khi đang online; offline trả rỗng để
// không tạo request mạng nào — SC-MAP-001, BR-MAP-01). Ảnh dùng làm ảnh pin đại diện trên bản đồ và carousel trong
// Bottom Sheet. Không ghi lưu trữ nghiệp vụ, chỉ giữ cache tạm trong RAM (TTL 30 phút < hạn signed URL 60 phút).
import { useEffect, useState } from 'react';
import { useM01Services, type M01Services } from '../../modules/m01/api/services';
import { lookupClient, type LookupClient } from '../../modules/m02/api/lookupClient';
import { mediaUrlClient, type MediaUrlClient } from '../../modules/m02/api/mediaUrl';

const EMPTY_PHOTOS: ReadonlyMap<string, readonly string[]> = new Map();
const MAX_QR_PER_CHECKPOINT = 4;
const MAX_IMAGES_PER_CHECKPOINT = 6;
const CACHE_TTL_MS = 30 * 60 * 1000;

let cached: { expiresAt: number; photos: ReadonlyMap<string, readonly string[]> } | null = null;
let inflight: Promise<ReadonlyMap<string, readonly string[]>> | null = null;

/** Xóa cache tạm trong RAM (dùng cho test). */
export function resetCheckpointQrPhotosCache(): void {
  cached = null;
  inflight = null;
}

export async function loadCheckpointQrPhotos(deps: {
  source: M01Services['source'];
  lookup?: LookupClient;
  mediaUrl?: MediaUrlClient;
}): Promise<ReadonlyMap<string, readonly string[]>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return EMPTY_PHOTOS;
  const lookup = deps.lookup ?? lookupClient;
  const mediaUrl = deps.mediaUrl ?? mediaUrlClient;

  const catalog = await deps.source.fetchCatalog();
  if (catalog.kind !== 'OK' || catalog.value.length === 0) return EMPTY_PHOTOS;

  const snapshots = await Promise.all(catalog.value.map((route) => deps.source.fetchActiveSnapshot(route.routeId)));

  // Gom sourceRef ảnh có sẵn trong `offlineResources` (OFFLINE_REQUIRED) và danh sách QR cần tra cứu (ONLINE_AVAILABLE)
  const refsByCheckpoint = new Map<string, Set<string>>();
  const qrIdsToLookup = new Map<string, Set<string>>();

  for (const result of snapshots) {
    if (result.kind !== 'OK' || !result.value) continue;
    for (const cp of result.value.checkpoints) {
      let refs = refsByCheckpoint.get(cp.checkpointId);
      if (!refs) {
        refs = new Set<string>();
        refsByCheckpoint.set(cp.checkpointId, refs);
      }
      if (cp.offlineResources && cp.offlineResources.length > 0) {
        for (const res of cp.offlineResources) {
          for (const ref of res.staticImages) {
            if (refs.size < MAX_IMAGES_PER_CHECKPOINT) refs.add(ref);
          }
        }
      } else {
        let qrs = qrIdsToLookup.get(cp.checkpointId);
        if (!qrs) {
          qrs = new Set<string>();
          qrIdsToLookup.set(cp.checkpointId, qrs);
        }
        for (const qrId of cp.qrIdentifiers) {
          if (qrs.size < MAX_QR_PER_CHECKPOINT) qrs.add(qrId);
        }
      }
    }
  }

  // Tra cứu live QR cho các điểm `ONLINE_AVAILABLE` chưa có ảnh trong snapshot
  await Promise.all(
    [...qrIdsToLookup.entries()].map(async ([checkpointId, qrs]) => {
      const refs = refsByCheckpoint.get(checkpointId) ?? new Set<string>();
      refsByCheckpoint.set(checkpointId, refs);
      if (refs.size >= MAX_IMAGES_PER_CHECKPOINT) return;
      const outcomes = await Promise.all([...qrs].map((qrId) => lookup.lookup(qrId)));
      for (const outcome of outcomes) {
        if (outcome.kind !== 'VALID') continue;
        for (const ref of outcome.content.staticImages) {
          if (refs.size < MAX_IMAGES_PER_CHECKPOINT) refs.add(ref);
        }
      }
    }),
  );

  const allRefs = [...new Set([...refsByCheckpoint.values()].flatMap((set) => [...set]))];
  if (allRefs.length === 0) return EMPTY_PHOTOS;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return EMPTY_PHOTOS;

  const signed = await mediaUrl.signedUrls(allRefs);
  const result = new Map<string, readonly string[]>();
  for (const [checkpointId, refs] of refsByCheckpoint.entries()) {
    const urls = [...refs].map((ref) => signed.get(ref)).filter((url): url is string => Boolean(url));
    if (urls.length > 0) result.set(checkpointId, urls);
  }
  return result;
}

export function useCheckpointQrPhotos(): ReadonlyMap<string, readonly string[]> {
  const { source } = useM01Services();
  const [photos, setPhotos] = useState<ReadonlyMap<string, readonly string[]>>(() =>
    cached && cached.expiresAt > Date.now() ? cached.photos : EMPTY_PHOTOS,
  );

  useEffect(() => {
    if (cached && cached.expiresAt > Date.now()) {
      setPhotos(cached.photos);
      return undefined;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return undefined;
    let cancelled = false;
    inflight ??= loadCheckpointQrPhotos({ source })
      .then((loaded) => {
        if (loaded.size > 0) cached = { expiresAt: Date.now() + CACHE_TTL_MS, photos: loaded };
        return loaded;
      })
      .catch(() => EMPTY_PHOTOS)
      .finally(() => {
        inflight = null;
      });

    void inflight.then((loaded) => {
      if (!cancelled && loaded.size > 0) setPhotos(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [source]);

  return photos;
}
