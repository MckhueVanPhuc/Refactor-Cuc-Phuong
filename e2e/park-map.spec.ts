// Park Map (specs/015-park-map tasks T044, T046; spec-Map US-MAP-01…05, SC-MAP-001…004). Chạy trên bản build MODE e2e
// (`preview:e2e`, có service worker); WebGL qua SwiftShader.
import { expect, test, type Page } from '@playwright/test';
import { chooseLanguage, mockPublication } from './m01/network';

test.use({ locale: 'vi-VN' });

const bubbleOf = (page: Page) => page.getByRole('button', { name: 'Mở bản đồ' });
const mapDialog = (page: Page) => page.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });

/**
 * Bong bóng có thể đang lấp ló (sau 3 s): chạm 1 chỉ hiện đủ (bong bóng còn đó), chạm 2 mới mở; mở thì bong bóng ẩn.
 * Khi lấp ló, tâm bong bóng nằm đúng mép màn hình: chạm vào nửa còn lộ như du khách, không chạm vào tâm.
 */
async function openMap(page: Page): Promise<void> {
  const bubble = bubbleOf(page);
  const tapVisibleHalf = async () => {
    const box = (await bubble.boundingBox())!;
    const side = await bubble.getAttribute('data-side');
    await bubble.click({ position: { x: side === 'right' ? box.width * 0.2 : box.width * 0.8, y: box.height / 2 } });
  };
  await tapVisibleHalf();
  await page.waitForTimeout(300);
  if (await bubble.isVisible()) await tapVisibleHalf();
  await expect(mapDialog(page)).toBeVisible();
}

async function readyOnCatalog(page: Page): Promise<void> {
  await mockPublication(page);
  await page.goto('/');
  await chooseLanguage(page);
  await expect(bubbleOf(page)).toBeVisible();
}

/**
 * Ghi phiên đang chạy + lượt ghé đúng dạng M02 ghi, với mã điểm dừng thật của spec-Map §5.3 (dữ liệu giả của M02 dùng
 * mã C1…C3 không có trên bản đồ), rồi tải lại để đọc mới. M02 giữ một CheckpointVisit cho mỗi (phiên, điểm dừng): ghi lại
 * cùng mã là QR #2 của cùng điểm.
 */
async function seedVisits(page: Page, checkpointIds: string[]): Promise<void> {
  await page.evaluate(
    (ids) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('cuc-phuong-quest');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(['playSessions', 'checkpointVisits'], 'readwrite');
          const sessionId = '0f8fad5b-d9cb-469f-a165-70867728950e';
          const now = new Date().toISOString();
          tx.objectStore('playSessions').put({
            sessionId,
            sourceHandoffId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
            routeId: 'route-a',
            contentVersion: 3,
            journeyCheckpoints: [],
            status: 'DANG_DIEN_RA',
            startedAt: now,
          });
          for (const checkpointId of ids) {
            tx.objectStore('checkpointVisits').put({ sessionId, checkpointId, qrIdentifier: `QR-${checkpointId.slice(0, 4)}`, checkedInAt: now });
          }
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    checkpointIds,
  );
  await page.reload();
  await expect(bubbleOf(page)).toBeVisible();
}

const CAVE = '9e7d1a73-50a9-4fc9-9125-880c7700a29c';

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

  // Chunk `map` (~1 MB) nạp và parse từ precache: lần chạy đầu trên máy chậm có thể quá 5 s mặc định
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Thiết bị không hiển thị được bản đồ lúc này')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /, (Chưa quét|Đã quét QR)$/ })).toHaveCount(15);
  await expect(page.getByRole('button', { name: 'Toàn cảnh' })).toBeVisible();
  await expect(page.getByText('© OpenStreetMap')).toBeVisible();

  expect(pmtiles).toEqual([{ fromServiceWorker: true, status: 200 }]);
  expect(external).toEqual([]);
  await context.setOffline(false);
});

test('US-MAP-01 — kéo thả hút mép trái và nhớ sau khi tải lại; lấp ló sau 3 s, chạm 1 hiện đủ, chạm 2 mở', async ({ page }) => {
  await readyOnCatalog(page);
  const box = (await bubbleOf(page).boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(200, 300, { steps: 10 });
  await page.mouse.up();
  await expect(bubbleOf(page)).toHaveAttribute('data-side', 'left');
  await expect(mapDialog(page)).toHaveCount(0);

  await page.reload();
  await expect(bubbleOf(page)).toHaveAttribute('data-side', 'left');

  await expect(bubbleOf(page)).toHaveAttribute('data-peek', 'true', { timeout: 6_000 });
  const peeked = (await bubbleOf(page).boundingBox())!;
  await page.mouse.click(peeked.x + peeked.width * 0.8, peeked.y + peeked.height / 2);
  await expect(bubbleOf(page)).not.toHaveAttribute('data-peek', 'true');
  await expect(mapDialog(page)).toHaveCount(0);
  await bubbleOf(page).click();
  await expect(mapDialog(page)).toBeVisible();
});

test('US-MAP-01.6 — bong bóng ẩn ở màn chọn ngôn ngữ, INTRO của Mila, /admin và /scan', async ({ page }) => {
  await mockPublication(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Chọn ngôn ngữ' })).toBeVisible();
  await expect(bubbleOf(page)).toHaveCount(0);
  await chooseLanguage(page, 'Tiếng Việt', { keepIntro: true });
  const intro = page.locator('[data-mascot-intro]');
  if (await intro.isVisible()) {
    await expect(bubbleOf(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
  await expect(bubbleOf(page)).toBeVisible();
  for (const path of ['/admin', '/scan']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(bubbleOf(page)).toHaveCount(0);
  }
});

test('US-MAP-02.2 — nút Back của trình duyệt đóng bản đồ, giữ nguyên màn và đường dẫn', async ({ page }) => {
  await readyOnCatalog(page);
  const url = page.url();
  await openMap(page);
  await page.goBack();
  await expect(mapDialog(page)).toHaveCount(0);
  expect(page.url()).toBe(url);
  await expect(page.getByRole('heading', { level: 1, name: 'Danh mục tuyến' })).toBeVisible();
  await expect(bubbleOf(page)).toBeVisible();
});

test('SC-MAP-003 — QR đầu tiên của điểm: chấm báo → mở thấy sáng + sóng, hết chấm báo; QR #2 cùng điểm không bật lại', async ({ page }) => {
  await readyOnCatalog(page);
  await expect(bubbleOf(page).locator('[data-map-badge]')).toHaveCount(0);
  await seedVisits(page, [CAVE]);
  await expect(bubbleOf(page).locator('[data-map-badge]')).toHaveCount(1);

  await openMap(page);
  const cave = page.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' });
  await expect(cave).toHaveAttribute('data-visited', 'true', { timeout: 20_000 });
  await expect(cave.locator('[data-pulse-ring]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Đóng bản đồ' }).click();
  await expect(bubbleOf(page).locator('[data-map-badge]')).toHaveCount(0);

  await seedVisits(page, [CAVE]);
  await expect(bubbleOf(page).locator('[data-map-badge]')).toHaveCount(0);
  await openMap(page);
  const again = page.getByRole('button', { name: 'Động Người Xưa, Đã quét QR' });
  await expect(again).toHaveAttribute('data-visited', 'true', { timeout: 20_000 });
  await expect(again.locator('[data-pulse-ring]')).toHaveCount(0);
});

test.describe('SC-MAP-004 — GPS cục bộ', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 20.346, longitude: 105.601, accuracy: 30 } });

  test('mặc định tắt; trong Vườn có chấm xanh và khoảng cách ước tính; ra ngoài Vườn báo ngoài khu vực', async ({ page, context }) => {
    await readyOnCatalog(page);
    await openMap(page);
    await expect(page.getByRole('status')).toHaveText('Vị trí đang tắt·Bật vị trí', { timeout: 20_000 });
    await page.getByRole('button', { name: 'Vị trí của tôi' }).click();
    await expect(page.getByRole('status')).toHaveText('Đang hiện vị trí của bạn');
    await page.getByRole('button', { name: /^Trung tâm Bống, / }).evaluate((element: HTMLElement) => element.click());
    await expect(page.getByText(/^Cách ước tính \d/)).toBeVisible();
    await context.setGeolocation({ latitude: 21.0285, longitude: 105.8542 });
    await expect(page.getByRole('status')).toHaveText('Bạn đang ở ngoài khu vực Vườn Quốc gia Cúc Phương');
  });
});

test.describe('SC-MAP-004 — không có quyền vị trí', () => {
  test.use({ permissions: [] });

  test('báo ngắn, bản đồ vẫn dùng được', async ({ page }) => {
    await readyOnCatalog(page);
    await openMap(page);
    await expect(page.getByRole('status')).toHaveText('Vị trí đang tắt·Bật vị trí', { timeout: 20_000 });
    await page.getByRole('button', { name: 'Bật vị trí' }).click();
    await expect(page.getByRole('status')).toHaveText(/Trình duyệt chưa được cấp quyền vị trí|Không lấy được vị trí lúc này/);
    await expect(page.getByRole('button', { name: 'Toàn cảnh' })).toBeVisible();
  });
});
