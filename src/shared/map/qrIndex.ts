// Bảng mã QR → điểm dừng đọc từ các snapshot công khai (spec-Map v1.4 US-MAP-03.2, OD-MAP-22). Khi mất mạng, M02 chỉ biết
// các mã của tuyến đang đi; bảng này cho Park Map nhận ra điểm của mã ngoài tuyến để sáng trên bản đồ. Chỉ là dữ liệu hiển
// thị: không tạo lượt ghé, không thay kết quả tra cứu của M02. localStorage lỗi thì coi như không có bảng.
import { z } from 'zod';

export const QR_INDEX_KEY = 'cpq.map.qrIndex.v1';

const schema = z.strictObject({ savedAt: z.number(), points: z.record(z.string(), z.string()) });
type QrIndex = z.infer<typeof schema>;

function read(): QrIndex | null {
  try {
    const parsed = schema.safeParse(JSON.parse(localStorage.getItem(QR_INDEX_KEY) ?? 'null'));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeMapQrIndex(points: Readonly<Record<string, string>>, savedAt: number = Date.now()): void {
  try {
    localStorage.setItem(QR_INDEX_KEY, JSON.stringify({ savedAt, points }));
  } catch {
    // Không lưu được: quét ngoài tuyến lúc mất mạng sẽ không sáng trên bản đồ.
  }
}

export function checkpointOfMapQr(qrIdentifier: string): string | null {
  const points = read()?.points;
  return points && Object.hasOwn(points, qrIdentifier) ? points[qrIdentifier]! : null;
}

/** Thời điểm lưu bảng gần nhất (ms); chưa có → 0. */
export function mapQrIndexSavedAt(): number {
  return read()?.savedAt ?? 0;
}
