import { test, expect } from '@playwright/test';
import { generateSync } from 'otplib';
import { enterPassword, enterTotp, fixtureSecret, signInFixture } from './admin-session';

test('enrolment displays its QR, manual key and ten one-time recovery codes', async ({ page }) => {
  await enterPassword(page, 'enrolment.admin@healthdastaan.local');
  await page.getByRole('button', { name: 'Set up authenticator' }).click();
  await expect(page.getByAltText('Authenticator enrolment QR code')).toBeVisible();
  await expect(page.getByText(fixtureSecret)).toBeVisible();
  await enterTotp(page);
  await expect(page.getByRole('listitem')).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'Continue to console' })).toBeDisabled();
  await page.getByLabel('I have saved them').check();
  await page.getByRole('button', { name: 'Continue to console' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByText('ABCDE-00000')).toHaveCount(0);
});

test('challenge cookie cannot access protected resources or be read by JavaScript', async ({
  page,
  context,
}) => {
  await enterPassword(page);
  await expect(page.getByLabel('Authenticator code')).toBeVisible();
  const cookies = await context.cookies();
  expect(cookies.find((cookie) => cookie.name === 'hd_admin_mfa')).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/api/proxy',
  });
  expect(
    cookies.some((cookie) => ['hd_admin_token', 'hd_admin_refresh'].includes(cookie.name))
  ).toBe(false);
  for (const path of ['/auth/me', '/admin/users']) {
    expect((await page.request.get('/api/proxy' + path)).status()).toBe(401);
  }
  expect((await page.request.get('/api/proxy/auth/mfa/challenge')).status()).toBe(403);
  expect((await page.request.post('/api/proxy/auth/mfa/challenge/other')).status()).toBe(403);
  expect((await page.request.post('/api/proxy/auth/mfa/recovery-codes/regenerate')).status()).toBe(
    401
  );
  expect(await page.evaluate(() => document.cookie)).not.toContain('hd_admin_mfa');
  await enterTotp(page);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /total registered users 42/i })).toBeVisible();
  expect((await context.cookies()).some((cookie) => cookie.name === 'hd_admin_mfa')).toBe(false);
});

test('wrong challenge code preserves the challenge and yields a safe message', async ({ page }) => {
  await enterPassword(page);
  const valid = generateSync({ secret: fixtureSecret });
  await page.getByLabel('Authenticator code').fill(valid === '000000' ? '000001' : '000000');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'We could not verify this code. Try again.' })
  ).toBeVisible();
  await expect(page.getByText('Fixture private detail')).toHaveCount(0);
  await expect(page.getByLabel('Authenticator code')).toBeVisible();
});

test('can challenge with a recovery code', async ({ page }) => {
  await enterPassword(page);
  await page.getByRole('button', { name: 'Use a recovery code' }).click();
  await page.getByLabel('Recovery code').fill('ABCDE-00000');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
});

test('security page rejects a reused code and regenerates with a fresh step', async ({ page }) => {
  const usedCode = await signInFixture(page);
  await page.goto('/security');
  const factor = page.getByLabel('Authenticator code');
  const submit = page.getByRole('button', { name: 'Regenerate recovery codes' });
  await factor.fill(usedCode);
  await submit.click();
  await expect(page.getByText('We could not verify this code. Try again.')).toBeVisible();
  const nextStep = Math.floor(Date.now() / 1000) + 30;
  await factor.fill(generateSync({ secret: fixtureSecret, epoch: nextStep }));
  await submit.click();
  await expect(page.getByText('ABCDE-00000')).toBeVisible();
});

test('compliance staff see authorized totals and audit navigation', async ({ page }) => {
  await enterPassword(page, 'compliance.admin@healthdastaan.local');
  await enterTotp(page);
  await expect(page.getByRole('link', { name: /Audit Events 42/i })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Identity & Merges' })).toHaveCount(0);
  await page.goto('/identity');
  await expect(page.getByRole('heading', { name: 'Access Denied' })).toBeVisible();
});

test('dashboard distinguishes a failed count and retries', async ({ page }) => {
  await page.route(
    '**/api/proxy/admin/users?limit=1',
    (route) => route.fulfill({ status: 503, json: { errorCode: 'INTERNAL_SERVER_ERROR' } }),
    { times: 1 }
  );
  await signInFixture(page);
  await expect(page.getByText('Dashboard totals could not be loaded.')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('link', { name: /total registered users 42/i })).toBeVisible();
});
