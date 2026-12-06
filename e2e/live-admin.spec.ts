import { test, expect } from '@playwright/test';
import { enterPassword, enterTotp } from './admin-session';

test('isolated dev admin can sign in using a fresh TOTP', async ({ page }) => {
  await enterPassword(page, process.env.TEST_ADMIN_EMAIL!, process.env.TEST_ADMIN_PASSWORD!);
  await enterTotp(page, process.env.TEST_ADMIN_TOTP_SECRET!);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
});
