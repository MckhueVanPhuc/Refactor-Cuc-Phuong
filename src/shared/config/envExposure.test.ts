// Không truyền nguyên `import.meta.env` (báo cáo hiệu năng 2026-12-08 §8.4 P3): Vite chỉ thay từng biến được gọi tên;
// truyền cả object làm MỌI biến `VITE_*` — gồm `VITE_VERCEL_*` do Vercel tự thêm — bị nhúng vào bundle công khai.
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('../../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });

describe('biến môi trường trong bundle', () => {
  it('phép quét thấy mã nguồn', () => {
    expect(Object.keys(sources)).toContain('./env.ts');
  });

  it('không file nào truyền nguyên import.meta.env làm đối số hay gán cả object', () => {
    const offenders = Object.entries(sources)
      .filter(([path]) => !/\.test\.tsx?$/.test(path))
      .filter(([, source]) => /import\.meta\.env\s*[,);]/.test(source) || /\{\s*\.\.\.import\.meta\.env\b/.test(source))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });
});
