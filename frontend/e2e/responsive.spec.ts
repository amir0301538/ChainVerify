import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shotDir = path.join(__dirname, '..', 'test-results', 'responsive-screenshots');

const viewports = [
  { name: '320', width: 320, height: 720 },
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '430', width: 430, height: 932 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1920', width: 1920, height: 1080 },
] as const;

async function assertNoPageHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      docScrollWidth: doc.scrollWidth,
      docClientWidth: doc.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
    };
  });
  expect(
    overflow.docScrollWidth,
    `document horizontal overflow at ${overflow.docClientWidth}px (scrollWidth ${overflow.docScrollWidth})`,
  ).toBeLessThanOrEqual(overflow.docClientWidth + 1);
  expect(
    overflow.bodyScrollWidth,
    `body horizontal overflow at ${overflow.bodyClientWidth}px (scrollWidth ${overflow.bodyScrollWidth})`,
  ).toBeLessThanOrEqual(overflow.bodyClientWidth + 1);
}

async function shot(page: Page, label: string, width: number) {
  await page.screenshot({
    path: path.join(shotDir, `${label}-${width}.png`),
    fullPage: true,
  });
}

test.describe('responsive public pages', () => {
  for (const vp of viewports) {
    test(`public shell @ ${vp.name}px`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      await page.goto('/');
      await expect(page.getByRole('heading', { name: /product authenticity/i })).toBeVisible();
      if (vp.width < 768) {
        await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible();
        await page.getByRole('button', { name: /open menu/i }).click();
        await expect(page.getByRole('navigation', { name: 'Public' })).toBeVisible();
        await page.getByRole('button', { name: /close menu/i }).click();
      } else {
        await expect(page.getByRole('link', { name: 'About' })).toBeVisible();
      }
      await assertNoPageHorizontalOverflow(page);
      await shot(page, 'landing', vp.width);

      await page.goto('/login');
      await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
      await assertNoPageHorizontalOverflow(page);
      if (vp.width === 375 || vp.width === 768 || vp.width === 1280) {
        await shot(page, 'login', vp.width);
      }

      await page.goto('/register');
      await expect(page.getByRole('heading', { name: 'Register' })).toBeVisible();
      await assertNoPageHorizontalOverflow(page);

      await page.goto('/verify');
      await expect(
        page.getByRole('heading', { name: /public product verification/i }),
      ).toBeVisible();
      await assertNoPageHorizontalOverflow(page);
      if (vp.width === 375 || vp.width === 768 || vp.width === 1280) {
        await shot(page, 'verify', vp.width);
      }

      await page.goto('/about');
      await assertNoPageHorizontalOverflow(page);

      await page.goto('/how-it-works');
      await expect(page.getByText(/Participants register/i)).toBeVisible();
      await assertNoPageHorizontalOverflow(page);
    });
  }
});

test.describe('responsive authenticated admin shell', () => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL || 'admin@chainverify.local';
  const adminPassword = process.env.E2E_ADMIN_PASSWORD || 'ChangeMeAdmin!234';

  for (const vp of [
    viewports.find((v) => v.width === 375)!,
    viewports.find((v) => v.width === 768)!,
    viewports.find((v) => v.width === 1280)!,
  ]) {
    test(`admin routes @ ${vp.name}px`, async ({ page }) => {
      test.skip(
        !adminPassword,
        'Set E2E_ADMIN_PASSWORD (or use seed default) to exercise authenticated layouts',
      );

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login');
      await page.getByLabel('Email').fill(adminEmail);
      await page.getByLabel('Password').fill(adminPassword);
      await page.getByRole('button', { name: /sign in/i }).click();

      const loggedIn = await page
        .waitForURL(/\/app/, { timeout: 15_000 })
        .then(() => true)
        .catch(() => false);

      test.skip(
        !loggedIn,
        'Backend/admin seed unavailable — public responsive checks still apply',
      );

      await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
      if (vp.width < 1024) {
        await expect(page.getByRole('button', { name: /open navigation/i })).toBeVisible();
        await page.getByRole('button', { name: /open navigation/i }).click();
        await expect(page.getByRole('navigation', { name: 'App' })).toBeVisible();
        await page.getByRole('button', { name: /close menu/i }).click();
      } else {
        await expect(page.locator('aside').getByRole('navigation', { name: 'App' })).toBeVisible();
      }
      await assertNoPageHorizontalOverflow(page);
      await shot(page, 'dashboard-admin', vp.width);

      const routes = [
        { path: '/app/wallet', label: 'wallet' },
        { path: '/app/admin/participants', label: 'participants' },
        { path: '/app/admin/transactions', label: 'transactions' },
        { path: '/app/admin/transfers', label: 'transfers' },
        { path: '/app/admin/products', label: 'products' },
        { path: '/app/profile', label: 'profile' },
      ] as const;

      for (const route of routes) {
        await page.goto(route.path);
        await page.waitForLoadState('networkidle').catch(() => undefined);
        await assertNoPageHorizontalOverflow(page);
        if (vp.width === 375 || vp.width === 1280) {
          await shot(page, route.label, vp.width);
        }
      }
    });
  }
});
