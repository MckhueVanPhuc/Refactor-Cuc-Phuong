// Ảnh điểm dừng của Park Map (spec-Map v1.4 US-MAP-03.1, 03.6, OD-MAP-20). Đọc ảnh đại diện đã lưu trên máy trước, rồi khi
// có mạng mới hỏi nguồn công khai M01/M02 (chỉ đọc) để bổ sung hoặc thay ảnh đã đổi. Mỗi điểm lưu một ảnh thu nhỏ, dùng cho
// pin và cho bottom sheet khi mất sóng; các ảnh còn lại của carousel chỉ là signed URL trong RAM. Mất mạng: không tạo
// request nào (SC-MAP-001). Cùng lượt đọc này lưu bảng mã QR → điểm dừng (OD-MAP-22).
import { mediaClient } from '../../modules/m01/api/mediaClient';
import { sourceClient, type SourceClient } from '../../modules/m01/api/sourceClient';
import { lookupClient, type LookupClient } from '../../modules/m02/api/lookupClient';
import { mediaUrlClient, type MediaUrlClient } from '../../modules/m02/api/mediaUrl';
import { MAPPED_CHECKPOINTS, mapQrIndexSavedAt, writeMapQrIndex } from '../../shared/map/index';
import { deleteStoredPhoto, isPhotoStoreAvailable, readStoredPhotos, writeStoredPhoto } from './photoStore';
import { shrinkPhoto } from './shrinkPhoto';

const MAX_QR_PER_CHECKPOINT = 4;
const MAX_IMAGES_PER_CHECKPOINT = 6;
/** Ngắn hơn hạn signed URL 60 phút. */
const GALLERY_TTL_MS = 30 * 60 * 1000;
const WARM_UP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const PARALLEL_DOWNLOADS = 4;

export type PhotoDeps = {
  source: Pick<SourceClient, 'fetchCatalog' | 'fetchActiveSnapshot'>;
  lookup: LookupClient;
  mediaUrl: MediaUrlClient;
  fetchImage: (signedUrl: string) => Promise<Blob | null>;
};

const DEFAULT_DEPS: PhotoDeps = {
  source: sourceClient,
  lookup: lookupClient,
  mediaUrl: mediaUrlClient,
  fetchImage: (url) => mediaClient.fetchImageBlob(url),
};

export type CheckpointPhotos = {
  /** Ảnh đại diện của từng điểm (URL dùng được ngay, kể cả khi mất mạng nếu đã lưu). */
  pins: ReadonlyMap<string, string>;
  /** Mọi ảnh của điểm (signed URL); chỉ dùng khi có mạng. */
  gallery: ReadonlyMap<string, readonly string[]>;
  /** Còn đang tìm ảnh: điểm chưa có ảnh hiện khung chờ. */
  loading: boolean;
};

const INITIAL: CheckpointPhotos = { pins: new Map(), gallery: new Map(), loading: true };

let state = INITIAL;
let storedRefs: Map<string, string> | null = null;
let galleryExpiresAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

export const getCheckpointPhotos = () => state;

export function subscribeCheckpointPhotos(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(patch: Partial<CheckpointPhotos>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function setPin(checkpointId: string, url: string | null): void {
  const pins = new Map(state.pins);
  if (url) pins.set(checkpointId, url);
  else pins.delete(checkpointId);
  update({ pins });
}

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export type PhotoRefs = {
  refs: ReadonlyMap<string, readonly string[]>;
  /** Mã QR → điểm dừng, của mọi tuyến đang hoạt động. */
  qrPoints: Readonly<Record<string, string>>;
  /** Điểm có lần tra cứu không cho biết ảnh (lỗi nguồn, tạm đóng): không kết luận là hết ảnh. */
  uncertain: ReadonlySet<string>;
  /** Mọi nguồn đều trả lời. */
  complete: boolean;
};

/** Đường dẫn ảnh của từng điểm: từ snapshot (OFFLINE_REQUIRED) hoặc tra cứu QR (ONLINE_AVAILABLE). Không đọc được danh mục hoặc danh mục rỗng → `null`. */
export async function loadPhotoRefs({ source, lookup }: Pick<PhotoDeps, 'source' | 'lookup'>): Promise<PhotoRefs | null> {
  const catalog = await source.fetchCatalog();
  if (catalog.kind !== 'OK' || catalog.value.length === 0) return null;
  const snapshots = await Promise.all(catalog.value.map((route) => source.fetchActiveSnapshot(route.routeId)));

  const refs = new Map<string, Set<string>>();
  const toLookup = new Map<string, Set<string>>();
  const qrPoints: Record<string, string> = {};
  const uncertain = new Set<string>();
  let complete = true;

  for (const result of snapshots) {
    if (result.kind !== 'OK') complete = false;
    if (result.kind !== 'OK' || !result.value) continue;
    for (const cp of result.value.checkpoints) {
      for (const qrId of cp.qrIdentifiers) qrPoints[qrId] = cp.checkpointId;
      const own = refs.get(cp.checkpointId) ?? new Set<string>();
      refs.set(cp.checkpointId, own);
      if (cp.offlineResources && cp.offlineResources.length > 0) {
        for (const ref of cp.offlineResources.flatMap((resource) => resource.staticImages)) {
          if (own.size < MAX_IMAGES_PER_CHECKPOINT) own.add(ref);
        }
      } else {
        const qrs = toLookup.get(cp.checkpointId) ?? new Set<string>();
        toLookup.set(cp.checkpointId, qrs);
        for (const qrId of cp.qrIdentifiers) if (qrs.size < MAX_QR_PER_CHECKPOINT) qrs.add(qrId);
      }
    }
  }

  await Promise.all(
    [...toLookup].map(async ([checkpointId, qrs]) => {
      const own = refs.get(checkpointId)!;
      if (own.size >= MAX_IMAGES_PER_CHECKPOINT) return;
      for (const outcome of await Promise.all([...qrs].map((qrId) => lookup.lookup(qrId)))) {
        if (outcome.kind === 'SOURCE_ERROR') complete = false;
        if (outcome.kind === 'SOURCE_ERROR' || outcome.kind === 'TEMPORARILY_CLOSED') uncertain.add(checkpointId);
        if (outcome.kind !== 'VALID') continue;
        for (const ref of outcome.content.staticImages) if (own.size < MAX_IMAGES_PER_CHECKPOINT) own.add(ref);
      }
    }),
  );
  return { refs: new Map([...refs].map(([id, own]) => [id, [...own]])), qrPoints, uncertain, complete };
}

async function readStored(): Promise<Map<string, string>> {
  if (storedRefs) return storedRefs;
  const stored = await readStoredPhotos(MAPPED_CHECKPOINTS.map((point) => point.checkpointId));
  storedRefs = new Map([...stored].map(([id, photo]) => [id, photo.ref]));
  if (stored.size > 0) update({ pins: new Map([...stored].map(([id, photo]) => [id, URL.createObjectURL(photo.blob)])) });
  return storedRefs;
}

async function run(deps: PhotoDeps): Promise<void> {
  const known = await readStored();
  if (isOffline()) return;
  const loaded = await loadPhotoRefs(deps);
  if (!loaded || isOffline()) return;
  // Chưa đủ ảnh thì ghi mốc 0 để lần tải sẵn sau chạy lại
  writeMapQrIndex(loaded.qrPoints, 0);

  const signed = await deps.mediaUrl.signedUrls([...new Set([...loaded.refs.values()].flat())]);
  const gallery = new Map<string, readonly string[]>();
  for (const [id, refs] of loaded.refs) {
    const urls = refs.map((ref) => signed.get(ref)).filter((url): url is string => Boolean(url));
    if (urls.length > 0) gallery.set(id, urls);
  }
  if (gallery.size > 0) galleryExpiresAt = Date.now() + GALLERY_TTL_MS;
  update({ gallery });

  let allStored = loaded.complete;
  const queue = [...MAPPED_CHECKPOINTS];
  const worker = async () => {
    for (let point = queue.shift(); point; point = queue.shift()) {
      const id = point.checkpointId;
      const ref = loaded.refs.get(id)?.[0];
      if (!ref) {
        // Điểm còn trong tuyến nhưng hết ảnh ở M03: bỏ bản lưu. Nguồn chưa trả lời đủ hoặc điểm không còn tuyến nào: giữ
        if (loaded.complete && loaded.refs.has(id) && !loaded.uncertain.has(id) && known.delete(id)) {
          await deleteStoredPhoto(id);
          setPin(id, null);
        }
        continue;
      }
      if (known.get(id) === ref) continue;
      const url = signed.get(ref);
      const original = url && isPhotoStoreAvailable() ? await deps.fetchImage(url) : null;
      const blob = original && (await shrinkPhoto(original));
      if (blob && (await writeStoredPhoto(id, { ref, blob }))) {
        known.set(id, ref);
        setPin(id, URL.createObjectURL(blob));
      } else {
        allStored = false;
        // Không lưu được: vẫn hiện ảnh trực tiếp trong lần mở này
        if (url && !state.pins.has(id)) setPin(id, url);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, worker));
  if (allStored) writeMapQrIndex(loaded.qrPoints);
}

/** Đọc ảnh đã lưu và cập nhật từ mạng nếu cần; gọi chồng nhau thì dùng chung một lượt. */
export function refreshCheckpointPhotos(deps: Partial<PhotoDeps> = {}): Promise<void> {
  if (inflight) return inflight;
  if (storedRefs && galleryExpiresAt > Date.now()) return Promise.resolve();
  if (!state.loading) update({ loading: true });
  inflight = run({ ...DEFAULT_DEPS, ...deps })
    .catch(() => undefined)
    .finally(() => {
      inflight = null;
      update({ loading: false });
    });
  return inflight;
}

/** Tải sẵn cho khách có chuyến, tối đa một lần mỗi ngày; bỏ qua khi mất mạng hoặc máy bật tiết kiệm dữ liệu. */
export async function warmUpCheckpointPhotos(deps: Partial<PhotoDeps> = {}): Promise<void> {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (isOffline() || connection?.saveData || !isPhotoStoreAvailable()) return;
  if (Date.now() - mapQrIndexSavedAt() < WARM_UP_INTERVAL_MS) return;
  await refreshCheckpointPhotos(deps);
}

/** Chỉ test dùng. */
export function resetCheckpointPhotosForTest(): void {
  state = INITIAL;
  storedRefs = null;
  galleryExpiresAt = 0;
  inflight = null;
}
