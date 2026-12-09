import { expect, test } from '@playwright/test';

test('landing page renders brand and CTAs', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /product authenticity/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /verify a product/i })).toBeVisible();
});

test('login and register routes are reachable', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Register' })).toBeVisible();
  await expect(page.getByLabel('Requested role')).toBeVisible();
});

test('protected app redirects anonymous users to login', async ({ page }) => {
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login/);
});

test('public verify page supports manual entry UI', async ({ page }) => {
  await page.goto('/verify');
  await expect(
    page.getByRole('heading', { name: /public product verification/i }),
  ).toBeVisible();
  await expect(page.getByLabel('Public product ID')).toBeVisible();
});

test('how it works page lists steps', async ({ page }) => {
  await page.goto('/how-it-works');
  await expect(page.getByText(/Participants register/i)).toBeVisible();
});
