import { test, expect } from '@playwright/test';

test.describe('P8 Admin BFF & Verification Security E2E', () => {
  test('1. BFF proxy rejects non-allowlisted paths and removed endpoints with 403 no-store', async ({
    request,
  }) => {
    const metricsRes = await request.get('/api/proxy/admin/metrics');
    expect(metricsRes.status()).toBe(403);
    const metricsJson = await metricsRes.json();
    expect(metricsJson.errorCode).toBe('PROXY_ROUTE_NOT_ALLOWED');
    expect(metricsRes.headers()['cache-control']).toContain('no-store');

    const legacyVerifRes = await request.get('/api/proxy/admin/practitioner-verifications');
    expect(legacyVerifRes.status()).toBe(403);

    const phrRes = await request.get('/api/proxy/phr/me');
    expect(phrRes.status()).toBe(403);
  });

  test('2. BFF /api/proxy/auth/me returns 401 no-store when unauthenticated', async ({
    request,
  }) => {
    const meRes = await request.get('/api/proxy/auth/me');
    expect(meRes.status()).toBe(401);
    expect(meRes.headers()['cache-control']).toContain('no-store');
  });

  test('3. Login posts to /api/proxy/auth/login and stores zero tokens in localStorage', async ({
    page,
  }) => {
    let loginCalled = false;
    await page.route('**/api/proxy/auth/login', async (route) => {
      loginCalled = true;
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          statusCode: 403,
          errorCode: 'WRONG_PORTAL',
          message: 'Access denied. Only authorized administrative accounts may sign in.',
        }),
      });
    });

    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.getByLabel(/Administrator Email/i).fill('patient@example.com');
    await page.getByLabel(/Security Password/i).fill('ValidPassword123!');
    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect.poll(() => loginCalled).toBe(true);
    await expect(
      page.getByRole('alert').filter({ hasText: 'Use the portal for your account to sign in.' })
    ).toBeVisible();
    await expect(
      page.getByText('Access denied. Only authorized administrative accounts may sign in.')
    ).toHaveCount(0);

    const storedToken = await page.evaluate(() =>
      window.localStorage.getItem('hd_admin_access_token')
    );
    expect(storedToken).toBeNull();
  });
});
