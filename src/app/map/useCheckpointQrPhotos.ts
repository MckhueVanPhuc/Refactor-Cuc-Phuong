// Ảnh điểm dừng cho màn bản đồ: theo dõi kho `checkpointPhotos` và cập nhật mỗi lần mở (spec-Map OD-MAP-20).
import { useEffect, useSyncExternalStore } from 'react';
import { useM01Services } from '../../modules/m01/api/services';
import { getCheckpointPhotos, refreshCheckpointPhotos, subscribeCheckpointPhotos, type CheckpointPhotos } from './checkpointPhotos';

export function useCheckpointQrPhotos(): CheckpointPhotos {
  const { source, media } = useM01Services();
  useEffect(() => {
    void refreshCheckpointPhotos({ source, fetchImage: (url) => media.fetchImageBlob(url) });
  }, [source, media]);
  return useSyncExternalStore(subscribeCheckpointPhotos, getCheckpointPhotos);
}

/** Ảnh cho carousel: mọi ảnh khi có mạng, ảnh đã lưu khi mất mạng. */
export function carouselImages({ pins, gallery }: CheckpointPhotos, checkpointId: string): readonly string[] | undefined {
  const pin = pins.get(checkpointId);
  const saved = pin ? [pin] : undefined;
  return navigator.onLine === false ? saved : (gallery.get(checkpointId) ?? saved);
}
