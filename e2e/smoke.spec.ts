import { test, expect } from '@playwright/test';

// Credentials injected exclusively via environment variables / CI secrets.
// When secrets are not set in isolated CI or offline environments, a synthetic mock session is used.
const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin.synthetic@healthdastaan.local';
const TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'Synthetic@AdminPass2026';

test.describe('HealthDastaan Admin Smoke Suite', () => {
  test.beforeEach(async ({ page }) => {
    // If running without live backend credentials, mock authentication endpoint and proxy endpoints
    if (!process.env.TEST_ADMIN_EMAIL) {
      await page.route('**/api/proxy/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            accessToken: 'synthetic-test-access-token',
            refreshToken: 'synthetic-test-refresh-token',
            user: {
              id: 'synthetic-admin-user-id',
              roles: ['admin', 'super_admin'],
              role: 'super_admin',
              email: TEST_ADMIN_EMAIL,
              fullName: 'Super Administrator',
            },
          }),
        });
      });

      await page.route('**/api/proxy/admin/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      });

      await page.route('**/api/proxy/audit/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { items: [], total: 0 } }),
        });
      });

      await page.route('**/api/proxy/organizations/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      });

      await page.route('**/api/proxy/identity/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { items: [], meta: { page: 1, limit: 15, total: 0, totalPages: 1 } },
          }),
        });
      });
    }
  });

  test('API health check endpoint returns 200 OK', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('healthdastaan-admin');
  });

  test('Login page renders with clinical branding and form controls', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveTitle(/HealthDastaan Admin/i);
    await expect(page.getByAltText('HealthDastaan').first()).toBeVisible();
    await expect(page.getByText('System Administration Portal')).toBeVisible();

    await expect(page.getByLabel(/Administrator Email/i)).toBeVisible();
    await expect(page.getByLabel(/Security Password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Sign In to Console/i })).toBeVisible();
  });

  test('Protected routes reject unauthenticated users and redirect to login', async ({ page }) => {
    // Attempting to access protected users page directly
    await page.goto('/users');

    // Should redirect to /login
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('button', { name: /Sign In to Console/i })).toBeVisible();

    // Attempting to access protected identity page directly
    await page.goto('/identity');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('button', { name: /Sign In to Console/i })).toBeVisible();
  });

  test('Authenticates and loads the clinical command dashboard shell', async ({ page }) => {
    test.skip(
      !process.env.TEST_ADMIN_EMAIL || !process.env.TEST_ADMIN_PASSWORD,
      'Skipping live authenticated test: TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD not set'
    );
    await page.goto('/login');

    // Fill development test admin credentials
    await page.getByLabel(/Administrator Email/i).fill(TEST_ADMIN_EMAIL);
    await page.getByLabel(/Security Password/i).fill(TEST_ADMIN_PASSWORD);
    await page.getByRole('button', { name: /Sign In to Console/i }).click();

    // Verify redirected to Dashboard
    await expect(page).toHaveURL(/\/(#.*)?$/, { timeout: 15000 });
    await expect(page.getByText(/HealthDastaan Services: Running Smoothly/i)).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('Total Registered Users')).toBeVisible();
    await expect(page.getByText('Pending Doctor Verifications')).toBeVisible();

    // Verify Sidebar Navigation is present
    await expect(page.getByRole('link', { name: 'User Management' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Identity & Merges/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Practitioner Verification/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Feature Flags & APIs' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Audit Logs' })).toBeVisible();
  });

  test('Navigation to modules renders appropriate views', async ({ page }) => {
    test.skip(
      !process.env.TEST_ADMIN_EMAIL || !process.env.TEST_ADMIN_PASSWORD,
      'Skipping live authenticated test: TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD not set'
    );
    // Login first
    await page.goto('/login');
    await page.getByLabel(/Administrator Email/i).fill(TEST_ADMIN_EMAIL);
    await page.getByLabel(/Security Password/i).fill(TEST_ADMIN_PASSWORD);
    await page.getByRole('button', { name: /Sign In to Console/i }).click();
    await expect(page.getByText(/HealthDastaan Services: Running Smoothly/i)).toBeVisible({
      timeout: 10000,
    });

    // Navigate to User Management
    await page.getByRole('link', { name: 'User Management' }).click();
    await expect(page).toHaveURL(/\/users/);
    await expect(page.getByText('User Accounts & Sessions')).toBeVisible();

    // Navigate to Identity Management
    await page.getByRole('link', { name: /Identity & Merges/i }).click();
    await expect(page).toHaveURL(/\/identity/);
    await expect(page.getByText('Master Patient Index & Identity Management')).toBeVisible();

    // Navigate to Feature Flags & APIs
    await page.getByRole('link', { name: 'Feature Flags & APIs' }).click();
    await expect(page).toHaveURL(/\/feature-flags/);
    await expect(page.getByText('Feature Settings & Service Controls')).toBeVisible();
  });
});
