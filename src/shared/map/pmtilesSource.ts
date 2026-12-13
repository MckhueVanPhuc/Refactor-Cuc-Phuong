// Nguồn tile bản đồ offline (specs/015-park-map tasks T019; research R-02). Tải cả file `/assets/map/cuc-phuong.pmtiles`
// một lần (từ Workbox precache khi offline), giữ trong RAM dưới dạng `File` và đọc tile bằng `FileSource`: không có range
// request `206` nào tới service worker. Tên File trùng khóa mà `pmtiles://` trong style.json trỏ tới.
// Chỉ chunk lazy `map` import file này (không xuất qua index.ts, để pmtiles không vào chunk trang đầu — research R-05).
import { FileSource, PMTiles, Protocol } from 'pmtiles';

export const PMTILES_URL = '/assets/map/cuc-phuong.pmtiles';

export type AddProtocol = (name: string, handler: Protocol['tilev4']) => void;
type FetchLike = (input: string) => Promise<Response>;

let ready: Promise<void> | null = null;

async function load(addProtocol: AddProtocol, fetchImpl: FetchLike): Promise<void> {
  const response = await fetchImpl(PMTILES_URL);
  if (!response.ok) throw new Error(`Không tải được dữ liệu bản đồ (HTTP ${response.status})`);
  const file = new File([await response.blob()], PMTILES_URL);
  const protocol = new Protocol();
  protocol.add(new PMTiles(new FileSource(file)));
  addProtocol('pmtiles', protocol.tilev4);
}

/** Gọi nhiều lần chỉ tải một lần; lỗi thì lần gọi sau thử lại. */
export function ensurePmtilesProtocol(addProtocol: AddProtocol, fetchImpl: FetchLike = (input) => fetch(input)): Promise<void> {
  if (!ready) {
    ready = load(addProtocol, fetchImpl).catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/** Chỉ test dùng. */
export function resetPmtilesForTest(): void {
  ready = null;
}
