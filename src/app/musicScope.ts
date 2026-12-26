// Màn nào được có nhạc nền (spec-M01 BR-M01-018 v3.9, spec-M02 BR-M02-027 v3.9; CHG-UX-2026-12-26-01): màn M01 và màn
// kết quả chuyến đi. Màn thực địa và màn quản trị im lặng. Đang có chuyến thì im ở mọi màn (m02/session/quietTrip).
import { PATHS } from './paths';

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function isMusicPath(pathname: string): boolean {
  if (under(pathname, `${PATHS.m02SessionEntry}/end`)) return true;
  return !['/admin', PATHS.m02SessionEntry, PATHS.scan, '/q'].some((base) => under(pathname, base));
}
