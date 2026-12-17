// Ảnh đại diện điểm dừng lưu trên máy (spec-Map v1.4 US-MAP-03.1, SC-MAP-001, OD-MAP-20): byte ảnh đã thu nhỏ, không phải
// signed URL, nên mở bản đồ là có ảnh ngay và vẫn đủ ảnh khi mất sóng. Dùng Cache Storage riêng, tách khỏi precache của
// Workbox và IndexedDB của M01/M02; chỉ chứa ảnh công khai của điểm dừng. Trình duyệt không hỗ trợ thì coi như rỗng.
const CACHE_NAME = 'cpq-park-map-photos-v1';
const REF_HEADER = 'x-source-ref';

/** `ref`: đường dẫn ảnh gốc, để biết ảnh ở M03 đã đổi. */
export type StoredPhoto = { ref: string; blob: Blob };

const keyOf = (checkpointId: string) => `/__park-map-photo/${encodeURIComponent(checkpointId)}`;

export const isPhotoStoreAvailable = () => typeof caches !== 'undefined';

export async function readStoredPhotos(checkpointIds: readonly string[]): Promise<Map<string, StoredPhoto>> {
  const photos = new Map<string, StoredPhoto>();
  if (!isPhotoStoreAvailable()) return photos;
  try {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(
      checkpointIds.map(async (id) => {
        const response = await cache.match(keyOf(id));
        if (response) photos.set(id, { ref: decodeURIComponent(response.headers.get(REF_HEADER) ?? ''), blob: await response.blob() });
      }),
    );
  } catch {
    // Không đọc được: tải lại từ mạng
  }
  return photos;
}

export async function writeStoredPhoto(checkpointId: string, { ref, blob }: StoredPhoto): Promise<boolean> {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(keyOf(checkpointId), new Response(blob, { headers: { 'content-type': blob.type, [REF_HEADER]: encodeURIComponent(ref) } }));
    return true;
  } catch {
    return false;
  }
}

export async function deleteStoredPhoto(checkpointId: string): Promise<void> {
  try {
    await (await caches.open(CACHE_NAME)).delete(keyOf(checkpointId));
  } catch {
    // Không xóa được: lần sau thử lại
  }
}
