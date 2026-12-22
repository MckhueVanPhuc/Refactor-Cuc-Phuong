// Park Map (specs/015-park-map tasks T044, T046; spec-Map US-MAP-01…05, SC-MAP-001…004). Chạy trên bản build MODE e2e
// (`preview:e2e`, có service worker); WebGL qua SwiftShader.
import { expect, test, type Page } from '@playwright/test';
import { chooseLanguage, defaultPublication, mockPublication } from './m01/network';

test.use({ locale: 'vi-VN' });

const bubbleOf = (page: Page) => page.getByRole('button', { name: 'Mở bản đồ' });
const mapDialog = (page: Page) => page.getByRole('dialog', { name: 'Bản đồ VQG Cúc Phương' });

/**
 * Bong bóng đứng nguyên trong mép (mờ nhẹ sau 3 s, không núp nửa): chạm 1 lần mở thẳng màn bản đồ (OD-MAP-12).
 * Nếu hộp thoại Mila hỏi bật vị trí lần đầu xuất hiện (OD-MAP-26), mặc định bấm "Để sau" trừ khi ca test muốn kiểm tra nó.
 */
async function openMap(page: Page, options: { keepGpsPrompt?: boolean } = {}): Promise<void> {
  await bubbleOf(page).click();
  await expect(mapDialog(page)).toBeVisible();
  // Chờ chunk lazy `MapOverlay` dựng xong (phân biệt với khung chờ `MapOverlayShell`)
  await expect(page.getByRole('button', { name: 'Tất cả' })).toBeVisible({ timeout: 20_000 });
  if (!options.keepGpsPrompt) {
    const later = page.getByRole('button', { name: 'Để sau' });
    if (await later.isVisible()) {
      await later.click();
      await expect(page.locator('[data-gps-prompt]')).toHaveCount(0);
    }
  }
}

async function readyOnCatalog(page: Page): Promise<void> {
  // Chặn OpenFreeMap trong các ca test kiểm tra logic UI để test chạy nhanh, ổn định và không phụ thuộc mạng ngoài
  await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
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
  await page.waitForLoadState('networkidle');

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

test('OD-MAP-20 — ảnh điểm dừng: lúc tải là khung chờ, không icon lá; tải lại khi mất mạng vẫn có ảnh, không request', async ({ page, context, baseURL }) => {
  // Mở bản đồ hai lần, vẽ WebGL bằng phần mềm
  test.setTimeout(120_000);
  await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
  const mock = defaultPublication();
  // Dữ liệu giả dùng mã riêng: gán điểm có ảnh đầu tiên thành một điểm thật trên bản đồ
  const withImages = mock.snapshots.flatMap((snapshot) => snapshot.checkpoints).find((cp) => cp.offlineResources?.some((r) => r.staticImages.length > 0))!;
  const originalId = withImages.checkpointId;
  for (const cp of mock.snapshots.flatMap((snapshot) => snapshot.checkpoints)) if (cp.checkpointId === originalId) cp.checkpointId = CAVE;
  await mockPublication(page, mock);
  await page.route('**/rest/v1/rpc/lookup_qr*', (route) => route.fulfill({ json: { outcome: 'INVALID' } }));
  await page.goto('/');
  // Ảnh dọc: từng kéo méo khung pin (Cây Sấu cổ thụ, 2026-12-17)
  const portrait = await page.screenshot({ clip: { x: 0, y: 0, width: 30, height: 90 } });
  await page.route('**/storage/v1/object/sign/quest-media/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.fulfill({ contentType: 'image/png', body: portrait }).catch(() => {});
  });
  await chooseLanguage(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForLoadState('networkidle');

  await openMap(page, { keepGpsPrompt: true });
  const frame = page.getByRole('button', { name: 'Động Người Xưa, Chưa quét' }).locator('[data-photo]');
  await expect(frame).toHaveAttribute('data-photo', 'loading', { timeout: 20_000 });
  await expect(frame).toHaveAttribute('data-photo', 'ready', { timeout: 20_000 });
  await expect(frame.locator('img')).toHaveAttribute('src', /^blob:/);
  expect(await frame.evaluate((element: HTMLElement) => [element.offsetWidth, element.offsetHeight])).toEqual([40, 40]);
  // Điểm không có ảnh vẫn dùng khung pin
  await expect(page.locator('[data-photo]')).toHaveCount(15);

  await context.setOffline(true);
  const external: string[] = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(new URL(baseURL!).origin)) external.push(request.url());
  });
  await page.reload();
  await openMap(page);
  await expect(frame).toHaveAttribute('data-photo', 'ready', { timeout: 20_000 });
  expect(await frame.locator('img').evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
  expect(external).toEqual([]);
  await context.setOffline(false);
});

test('US-MAP-01 — kéo thả hút mép trái và nhớ sau khi tải lại; mờ nhẹ tại chỗ sau 3 s, 1 chạm mở ngay', async ({ page }) => {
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

  await expect(bubbleOf(page)).toHaveAttribute('data-idle', 'true', { timeout: 6_000 });
  await openMap(page);
  await page.getByRole('button', { name: 'Khu hồ Mạc', exact: true }).click();
  const heading = page.getByRole('heading', { name: 'Khu hồ Mạc' });
  await expect(heading).toBeVisible();
  await expect(page.getByText(/Hồ nước tự nhiên yên bình/)).toBeVisible();
  expect(await heading.evaluate((el) => getComputedStyle(el.parentElement!).scrollbarWidth)).toBe('none');

  // Đóng bottom sheet bằng Esc (cùng đường dẫn trượt xuống với chạm nền bản đồ) → chạy hiệu ứng đóng rồi mới gỡ khỏi DOM
  const card = page.locator('[data-point-card]');
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('data-closing', 'true');
  await expect(card).toHaveCount(0);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
  test(`OD-MAP-14 — chọn điểm dừng: pin nằm trọn giữa thanh chọn và bottom sheet (${viewport.width}×${viewport.height})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await readyOnCatalog(page);
    await openMap(page);
    const chip = page.getByRole('navigation').getByRole('button', { name: 'Động Người Xưa' });
    const pin = page.getByRole('button', { name: 'Động Người Xưa, Chưa quét' });
    await expect(pin).toBeVisible({ timeout: 20_000 });
    await chip.click();
    const card = page.locator('[data-point-card]');
    await expect(card).toBeVisible();
    await expect
      .poll(
        async () => {
          const [pinBox, chipBox, cardBox] = [await pin.boundingBox(), await chip.boundingBox(), await card.boundingBox()];
          return pinBox!.y >= chipBox!.y + chipBox!.height && pinBox!.y + pinBox!.height <= cardBox!.y;
        },
        { timeout: 30_000 },
      )
      .toBe(true);
  });
}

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

test.describe('SC-MAP-004 — GPS cục bộ (OD-MAP-25, OD-MAP-26, OD-MAP-27)', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 20.346, longitude: 105.601, accuracy: 30 } });

  test('offline fallback: đã cấp quyền thì tự bật không hỏi lại, không hiện thanh GPS khi trong Vườn; ra ngoài Vườn báo gọn đóng được', async ({ page, context }) => {
    await readyOnCatalog(page);
    await openMap(page, { keepGpsPrompt: true });
    // Đã granted: bỏ qua hộp thoại Mila, tự hiện chấm xanh và ẩn thanh GPS cố định
    await expect(page.locator('[data-gps-prompt]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Vị trí của tôi' })).toHaveAttribute('data-gps-control', 'on', { timeout: 20_000 });
    await expect(page.getByRole('status')).toHaveCount(0);
    await page.getByRole('button', { name: /^Trung tâm Bống, / }).evaluate((element: HTMLElement) => element.click());
    await expect(page.getByRole('heading', { name: 'Trung tâm Bống' })).toBeVisible();
    await expect(page.getByText(/^Cách ước tính \d/)).toHaveCount(0);
    await context.setGeolocation({ latitude: 21.0285, longitude: 105.8542 });
    await expect(page.getByRole('status')).toContainText('Bạn đang ở ngoài khu vực phạm vi');
    await page.getByRole('button', { name: 'Đóng thông báo vị trí' }).click();
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('online Hybrid (OD-MAP-24, OD-MAP-25, OD-MAP-27): nạp style OpenFreeMap, tự định vị tại Hà Nội và không hiện thanh GPS cố định', async ({ page, context }) => {
    await page.route('https://tiles.openfreemap.org/styles/liberty', (route) =>
      route.fulfill({
        contentType: 'application/json',
        json: {
          version: 8,
          name: 'Liberty Mock',
          sources: {},
          layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f4f1ea' } }],
        },
      }),
    );
    await mockPublication(page);
    await page.goto('/');
    await chooseLanguage(page);
    await context.setGeolocation({ latitude: 21.0285, longitude: 105.8542 });
    await openMap(page, { keepGpsPrompt: true });
    await expect(page.getByText('© OpenFreeMap · © OpenStreetMap')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Vị trí của tôi' })).toHaveAttribute('data-gps-control', 'on', { timeout: 20_000 });
    await expect(page.getByRole('status')).toHaveCount(0);
  });
});

test.describe('SC-MAP-004 — chưa cấp quyền & hộp thoại Mila lần đầu (trong app và quét tự do)', () => {
  test.use({ permissions: [] });

  test('trong app: mở bản đồ lần đầu hiện hộp thoại Mila; bấm "Bật vị trí" khi bị chặn hiện nút Thử lại + Cách bật + đóng', async ({ page }) => {
    await readyOnCatalog(page);
    await openMap(page, { keepGpsPrompt: true });
    await expect(page.getByRole('alertdialog', { name: 'Bật vị trí để xem bạn đang ở đâu nhé?' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Bật vị trí' }).click();
    await expect(page.locator('[data-gps-prompt]')).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText(/Trình duyệt chưa được cấp quyền vị trí|Không lấy được vị trí lúc này/);
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
    const howTo = page.getByRole('button', { name: 'Cách bật' });
    if (await howTo.isVisible()) {
      await howTo.click();
      await expect(page.locator('[data-gps-guide]')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Đóng thông báo vị trí' }).click();
    await expect(page.getByRole('status')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Toàn cảnh' })).toBeVisible();
  });

  test('quét tự do (/q/Q1a): mở bản đồ lần đầu vẫn hiện hộp thoại Mila 1 lần, bấm Để sau thì ẩn sạch thanh GPS và không hỏi lại', async ({ page }) => {
    await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
    await mockPublication(page);
    await page.route('**/rest/v1/rpc/lookup_qr*', (route) =>
      route.fulfill({
        json: {
          outcome: 'VALID',
          checkpointId: CAVE,
          checkpointName: { vi: 'Động Người Xưa', en: 'Prehistoric Man Cave' },
          content: {
            title: { vi: 'Cửa hang Động Người Xưa', en: 'Cave Entrance' },
            body: { vi: 'Giới thiệu nhanh.', en: 'Short intro.' },
            images: [],
            audio: [],
          },
        },
      }),
    );
    await page.goto('/q/Q1a');
    await expect(bubbleOf(page)).toBeVisible({ timeout: 20_000 });
    await openMap(page, { keepGpsPrompt: true });
    await expect(page.getByRole('alertdialog', { name: 'Bật vị trí để xem bạn đang ở đâu nhé?' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Để sau' }).click();
    await expect(page.locator('[data-gps-prompt]')).toHaveCount(0);
    await expect(mapDialog(page).getByRole('status')).toHaveCount(0);
    await page.getByRole('button', { name: 'Đóng bản đồ' }).click();
    // Mở lại lần 2 không hiện lại hộp thoại Mila
    await openMap(page, { keepGpsPrompt: true });
    await expect(page.locator('[data-gps-prompt]')).toHaveCount(0);
  });
});
