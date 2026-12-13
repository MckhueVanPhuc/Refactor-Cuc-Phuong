// Park Map (specs/015-park-map tasks T044; spec-Map US-MAP-05, SC-MAP-001): sau lần mở đầu có mạng, tắt mạng hoàn toàn
// thì bong bóng vẫn mở được bản đồ VQG Cúc Phương từ precache — nền bản đồ, 15 điểm dừng có tọa độ — và không có request
// nào ra domain bên ngoài. Chạy trên bản build MODE e2e (`preview:e2e`, có service worker); WebGL qua SwiftShader.
import { expect, test, type Page } from '@playwright/test';
import { chooseLanguage, mockPublication } from './m01/network';

test.use({ locale: 'vi-VN' });

/** Bong bóng có thể đang lấp ló (sau 3 s): chạm 1 hiện đủ, chạm 2 mở. */
async function openMap(page: Page): Promise<void> {
  const bubble = page.getByRole('button', { name: 'Mở bản đồ' });
  const dialog = page.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });
  for (let attempt = 0; attempt < 2 && (await dialog.count()) === 0; attempt += 1) {
    await bubble.click();
    await page.waitForTimeout(200);
  }
  await expect(dialog).toBeVisible();
}

test('SC-MAP-001 — offline: mở bản đồ từ precache, đủ 15 điểm dừng, 0 request ra domain ngoài', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^(https?):/.test(url) && !url.startsWith(origin)) external.push(url);
  });

  await mockPublication(page);
  await page.goto('/');
  await chooseLanguage(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  // Bỏ ghi nhận request giả lập Data API của lần mở có mạng: từ đây mọi request ra ngoài đều là lỗi
  external.length = 0;
  const pmtiles: { fromServiceWorker: boolean; status: number }[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('/assets/map/cuc-phuong.pmtiles')) {
      pmtiles.push({ fromServiceWorker: response.fromServiceWorker(), status: response.status() });
    }
  });

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Danh mục tuyến' })).toBeVisible();
  await openMap(page);

  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByText('Thiết bị không hiển thị được bản đồ lúc này')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /, (Chưa quét|Đã quét QR)$/ })).toHaveCount(15);
  await expect(page.getByRole('button', { name: 'Toàn cảnh' })).toBeVisible();
  await expect(page.getByText('© OpenStreetMap')).toBeVisible();

  expect(pmtiles).toEqual([{ fromServiceWorker: true, status: 200 }]);
  expect(external).toEqual([]);
  await context.setOffline(false);
});
