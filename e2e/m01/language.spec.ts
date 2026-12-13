// Quickstart M01 V1–V3 (US-M01-01; tasks T038) trên bản build MODE e2e (project `m01`).
import { expect, test } from '@playwright/test';
import { publicationFixture } from '../../src/shared/contracts/__fixtures__/publication';
import { contextFromSnapshot, packageFromPublication } from '../../src/modules/m01/testing/packageFixture';
import { callM01Hook, dumpStores, PACKAGE_STORES } from './helpers';
import { closeMascotIntro, mockPublication } from './network';
import { mockLookup, mockStorage } from '../m02/network';

test.use({ locale: 'vi-VN' });

test('V1 — mở / lần đầu: panel chọn ngôn ngữ chặn trang; chọn English → lưu en, UI tiếng Anh', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Chọn ngôn ngữ' })).toBeVisible();
  await expect(page.getByText('Choose your language', { exact: true })).toBeVisible();
  await expect(page.getByRole('banner')).toHaveCount(0);

  await page.getByRole('button', { name: 'English' }).click();
  await closeMascotIntro(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Routes' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
  expect((await dumpStores(page, ['languagePreference'])).languagePreference).toEqual([
    { slot: 'current', languageCode: 'en' },
  ]);

  // Tải lại: không hỏi lại
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Routes' })).toBeVisible();
});

// Trang /q/{qrIdentifier} thuộc M02 (SCR-M02-004); lookup và Storage giả bằng mock của E2E M02.
for (const { locale, heading } of [
  { locale: 'vi-VN', heading: 'Đối tượng Q1a' },
  { locale: 'en-US', heading: 'Object Q1a' },
]) {
  test.describe(`V2 — ${locale}`, () => {
    test.use({ locale });

    test(`V2 — mở /q/{id} lần đầu với ${locale}: không panel, hiển thị theo thiết bị, store trống`, async ({ page }) => {
      await mockLookup(page);
      await mockStorage(page);
      await page.goto('/q/Q1a');
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText('Chọn ngôn ngữ', { exact: true })).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2));
      expect((await dumpStores(page, ['languagePreference'])).languagePreference).toEqual([]);
    });
  });
}

test('V3 — offline, bấm VI/EN trên SCR-M01-003 có gói: UI đổi ngay; gói và context không đổi', async ({ page, context }) => {
  const { routes, snapshots } = publicationFixture();
  await mockPublication(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Tiếng Việt' }).click();
  await callM01Hook(page, 'seedPackage', packageFromPublication(routes.A, snapshots.A));
  await callM01Hook(page, 'seedContext', contextFromSnapshot(snapshots.A));
  await page.goto('/routes/route-a');
  await expect(page.getByRole('heading', { level: 1, name: 'Tuyến thử Bách Thảo' })).toBeVisible();
  const before = await dumpStores(page, [...PACKAGE_STORES, 'selectedRouteContext']);

  await context.setOffline(true);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Test Botanic trail' })).toBeVisible();
  await expect(page.getByText('Test gate A')).toBeVisible();
  await expect(page.getByRole('button', { name: 'EN', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'VI' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tuyến thử Bách Thảo' })).toBeVisible();

  expect(await dumpStores(page, [...PACKAGE_STORES, 'selectedRouteContext'])).toEqual(before);
  expect((await dumpStores(page, ['languagePreference'])).languagePreference).toEqual([
    { slot: 'current', languageCode: 'vi' },
  ]);
  await context.setOffline(false);
});
