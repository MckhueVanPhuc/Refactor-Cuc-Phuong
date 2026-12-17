// Thu nhỏ ảnh điểm dừng trước khi lưu (spec-Map OD-MAP-20): ảnh gốc của M03 có thể nặng hàng MB, trong khi pin rộng 40 px
// và bottom sheet rộng bằng màn điện thoại. JPEG vì mọi trình duyệt đều mã hóa được từ canvas.
const MAX_SIDE = 640;
const QUALITY = 0.8;

/** Ảnh không đọc được hoặc trình duyệt không hỗ trợ → `null`. */
export async function shrinkPhoto(original: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(original);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
  } catch {
    return null;
  }
}
