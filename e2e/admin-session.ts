import { expect, type Page } from '@playwright/test';
import { generateSync } from 'otplib';

export const fixtureSecret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
export const fixtureEmail = 'admin.synthetic@healthdastaan.local';
export const fixturePassword = 'Synthetic@AdminPass2026';

export async function enterPassword(page: Page, email = fixtureEmail, password = fixturePassword) {
  await page.goto('/login');
  await page.getByLabel('Administrator Email').fill(email);
  await page.getByLabel('Security Password').fill(password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
}

export async function enterTotp(page: Page, secret = fixtureSecret) {
  const code = generateSync({ secret });
  await page.getByLabel('Authenticator code').fill(code);
  await page.getByRole('button', { name: 'Verify code' }).click();
  return code;
}

export async function signInFixture(page: Page) {
  await enterPassword(page);
  const code = await enterTotp(page);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  return code;
}
