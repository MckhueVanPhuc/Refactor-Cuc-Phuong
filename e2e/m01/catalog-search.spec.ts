// Tìm tuyến ở danh mục (spec-M01 v3.4 FR-M01-015; CHG-SEARCH-2026-11-30-01 §6 mục 1, 4, 5, 8).
import { expect, test } from '@playwright/test';
import { chooseLanguage, mockPublication } from './network';

const searchbox = (page: import('@playwright/test').Page) =>
  page.getByRole('searchbox', { name: 'Tìm tuyến theo tên tuyến hoặc điểm dừng' });

test('gõ không dấu lọc theo điểm dừng; mở tuyến rồi quay lại vẫn giữ từ khóa; tải lại thì mất', async ({ page }) => {
  await mockPublication(page);
  await page.goto('/');
  await chooseLanguage(page);
  const list = page.getByTestId('catalog-list');
  await expect(list.getByRole('listitem')).toHaveCount(2);

  await searchbox(page).fill('diem thu b2');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list.getByText('Có điểm dừng: Điểm thử B2')).toBeVisible();

  await list.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/routes\//);
  await page.goBack();
  await expect(searchbox(page)).toHaveValue('diem thu b2');
  await expect(list.getByRole('listitem')).toHaveCount(1);

  await page.reload();
  await expect(searchbox(page)).toHaveValue('');
  await expect(list.getByRole('listitem')).toHaveCount(2);
});

test('không khớp → câu có từ khóa và nút Xóa tìm kiếm; ô có vùng chạm đủ và không cuộn ngang ở 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mockPublication(page);
  await page.goto('/');
  await chooseLanguage(page);
  await searchbox(page).fill('thác nước');
  await expect(page.getByText('Không có tuyến hay điểm dừng nào khớp với "thác nước".')).toBeVisible();
  // Nút × trong ô và nút dưới câu kết quả rỗng cùng tên
  const clearButtons = page.getByRole('button', { name: 'Xóa tìm kiếm' });
  await expect(clearButtons).toHaveCount(2);
  for (const box of [await searchbox(page).boundingBox(), await clearButtons.first().boundingBox()]) {
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await clearButtons.last().click();
  await expect(page.getByTestId('catalog-list').getByRole('listitem')).toHaveCount(2);
  await expect(searchbox(page)).toBeFocused();
});
