// Bướm, đom đóm, chim nhỏ ở phần giữa màn danh mục (design-system §9.3c; chủ dự án chọn phương án B có chỉnh 2026-11-29):
// lặp liên tục khi có trang trí, dừng bằng công tắc "Hiệu ứng chuyển động"; không có khi tiết kiệm dữ liệu; không nhận con
// trỏ nên bấm thẻ vẫn mở tuyến; dải bay nằm dưới ô "Gợi ý tuyến" và Mila.
import { expect, test, type Page } from '@playwright/test';
import { chooseLanguage, mockPublication } from './network';

const BAND = '[data-catalog-critters]';

async function open(page: Page) {
  await mockPublication(page);
  await page.goto('/');
  await chooseLanguage(page);
  await expect(page.locator('[data-mascot-slot="catalog-hero"] [data-mascot-mode="DOCK"]')).toBeVisible();
}

const critterAnimations = (page: Page) =>
  page.evaluate((band) =>
    document
      .getAnimations()
      .filter((a) => (a.effect as KeyframeEffect | null)?.target instanceof Element && ((a.effect as KeyframeEffect).target as Element).closest(band))
      .map((a) => ({ iterations: Number(a.effect!.getComputedTiming().iterations), state: a.playState })),
  BAND);

test('bướm, chim, đom đóm lặp liên tục; ẩn với công nghệ hỗ trợ; không nhận con trỏ; dưới hero; tắt công tắc → dừng', async ({ page }) => {
  await open(page);
  const band = page.locator(BAND);
  await expect(band).toHaveAttribute('aria-hidden', 'true');
  await expect(band).toBeVisible();
  expect(await band.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  // 2 bướm, 1 chim, 4 đom đóm: mỗi con một animation đường bay và một animation vỗ cánh/nhấp nháy
  const running = await critterAnimations(page);
  expect(running.length).toBe(14);
  for (const animation of running) expect(animation.iterations).toBe(Number.POSITIVE_INFINITY);
  // Dải bay bắt đầu dưới ô Gợi ý tuyến và Mila
  const bandTop = (await band.boundingBox())!.y;
  const recommend = (await page.getByRole('link', { name: 'Gợi ý tuyến' }).boundingBox())!;
  const mila = (await page.getByRole('button', { name: 'Hỏi Mila' }).boundingBox())!;
  expect(bandTop).toBeGreaterThanOrEqual(recommend.y + recommend.height);
  expect(bandTop).toBeGreaterThanOrEqual(mila.y + mila.height);
  // Công tắc tắt → không còn con vật (WCAG 2.2.2)
  await page.evaluate(() => {
    document.documentElement.dataset['decor'] = 'off';
    document.documentElement.dataset['motion'] = 'reduced';
  });
  await expect(band).toBeHidden();
  expect(await critterAnimations(page)).toEqual([]);
});

test('con vật bay trên thẻ nhưng không cản bấm: chạm thẻ dưới dải bay vẫn mở chi tiết tuyến', async ({ page }) => {
  await open(page);
  const card = page.getByRole('link', { name: /Tuyến thử Ao Hồ/ });
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  const band = (await page.locator(BAND).boundingBox())!;
  // Bấm vào điểm của thẻ nằm trong dải bay
  const y = Math.max(box.y + box.height / 2, band.y + 4);
  await page.mouse.click(box.x + box.width / 2, Math.min(y, box.y + box.height - 4));
  await expect(page).toHaveURL(/\/routes\//);
});

test('tiết kiệm dữ liệu → không có con vật, không animation', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true, addEventListener() {}, removeEventListener() {} }, configurable: true }));
  await open(page);
  await expect(page.locator(BAND)).toBeHidden();
  expect(await critterAnimations(page)).toEqual([]);
});
