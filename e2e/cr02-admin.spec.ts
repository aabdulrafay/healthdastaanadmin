import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { signInFixture, enterPassword, enterTotp } from './admin-session';

const APP_UUID = '550e8400-e29b-41d4-a716-446655440101';
const REQ_UUID = '550e8400-e29b-41d4-a716-446655440102';
const SESS_OTHER_UUID = '550e8400-e29b-41d4-a716-446655440103';
const SESS_CURR_UUID = '550e8400-e29b-41d4-a716-446655440104';
const APPT_UUID = '550e8400-e29b-41d4-a716-446655440105';
const ADMIN_OTHER_UUID = '550e8400-e29b-41d4-a716-446655440106';

test.describe('CR-02 Admin Portal Refinement E2E', () => {
  test('security headers, no-store, and BFF allowlist rejections', async ({ page, request }) => {
    const loginRes = await request.get('/login');
    expect(loginRes.status()).toBe(200);
    const headers = loginRes.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['strict-transport-security']).toContain('max-age=31536000');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-powered-by']).toBeUndefined();

    await signInFixture(page);
    const blockedRes = await page.request.post('/api/proxy/admin/payments', { data: {} });
    expect(blockedRes.status()).toBe(403);
    expect((await blockedRes.json()).errorCode).toBe('PROXY_ROUTE_NOT_ALLOWED');
    expect(blockedRes.headers()['cache-control']).toContain('no-store');

    const docsRes = await page.request.get('/admins');
    expect(docsRes.headers()['cache-control']).toContain('no-store');
  });

  test('admins validation, account name update, active sessions, checklist approval, change requests, capabilities, payments, dialog trap, and Axe', async ({
    page,
  }) => {
    let myFullName = 'Synthetic Administrator';
    let categoriesState = [
      {
        code: 'physician',
        display: 'Medical Doctor (MBBS / MD)',
        active: true,
        canPrescribeMedicines: true,
        canOrderLabTests: true,
        canRecordDiagnoses: true,
        canWriteClinicalNotes: true,
      },
    ];
    let pendingRequests = [
      {
        id: REQ_UUID,
        userId: '550e8400-e29b-41d4-a716-446655440199',
        role: 'practitioner',
        field: 'identity_number',
        newValue: null,
        valueProvided: true,
        reason: 'Updated NADRA CNIC spelling',
        supportingDocumentId: null,
        supportingCredentialId: null,
        createdAt: '2026-12-12T10:00:00.000Z',
      },
    ];
    let pmdcCheckedOnServer = false;
    let approvedStatus: 'pending' | 'approved' = 'pending';
    let paymentHeaders: Record<string, string> = {};

    await page.route('**/api/proxy/auth/me', (route) =>
      route.fulfill({
        json: {
          id: '629568d8-6b55-43d4-a977-98d8db237b37',
          email: 'admin.synthetic@healthdastaan.local',
          fullName: myFullName,
          role: 'super_admin',
          roles: ['admin', 'super_admin'],
          department: 'Executive Governance',
        },
      })
    );
    await page.route('**/api/proxy/admin/me/name', async (route) => {
      const body = route.request().postDataJSON() as { fullName: string };
      myFullName = body.fullName;
      return route.fulfill({
        json: {
          id: '629568d8-6b55-43d4-a977-98d8db237b37',
          email: 'admin.synthetic@healthdastaan.local',
          fullName: myFullName,
          role: 'super_admin',
          roles: ['admin', 'super_admin'],
        },
      });
    });
    await page.route('**/api/proxy/auth/sessions', (route) =>
      route.fulfill({
        json: [
          {
            id: SESS_CURR_UUID,
            device: 'Current Chrome Workstation',
            createdAt: '2026-12-14T08:00:00.000Z',
            lastActiveAt: '2026-12-14T09:00:00.000Z',
            current: true,
          },
          {
            id: SESS_OTHER_UUID,
            device: 'Secondary Firefox Browser',
            createdAt: '2026-12-13T08:00:00.000Z',
            lastActiveAt: '2026-12-13T09:00:00.000Z',
            current: false,
          },
        ],
      })
    );
    await page.route('**/api/proxy/auth/sessions/sign-out-others', (route) =>
      route.fulfill({ json: { revokedCount: 1 } })
    );

    await page.route('**/api/proxy/admin/admins*', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          json: [
            {
              id: ADMIN_OTHER_UUID,
              email: 'legacy.ops@healthdastaan.local',
              fullName: null,
              roles: ['support_admin'],
              department: 'Support',
              status: 'active',
              createdAt: '2026-11-01T10:00:00.000Z',
            },
          ],
        });
      }
      return route.continue();
    });

    await page.route(/\/api\/proxy\/admin\/practitioners/, async (route) => {
      const reqUrl = new URL(route.request().url());
      if (reqUrl.pathname.endsWith('/pmdc-register-check')) {
        pmdcCheckedOnServer = true;
        return route.fulfill({
          json: { id: APP_UUID, pmdcRegisterCheckedAt: '2026-12-14T10:00:00.000Z' },
        });
      }
      if (reqUrl.pathname.endsWith('/approve')) {
        approvedStatus = 'approved';
        return route.fulfill({ json: { id: APP_UUID, verificationStatus: 'approved' } });
      }
      if (reqUrl.pathname.endsWith(`/${APP_UUID}`)) {
        return route.fulfill({
          json: {
            id: APP_UUID,
            userId: '550e8400-e29b-41d4-a716-446655440190',
            givenName: 'Tariq',
            familyName: 'Mahmood',
            category: 'physician',
            categoryReference: { code: 'physician', display: 'Medical Doctor (MBBS / MD)' },
            registrationAuthority: 'PMDC',
            registrationNumber: '54321-P',
            verificationStatus: approvedStatus,
            pmdcRegisterCheckedAt: pmdcCheckedOnServer ? '2026-12-14T10:00:00.000Z' : null,
            qualifications: [{ qualificationCode: 'MBBS', qualificationYear: 2018 }],
            specializations: [{ specializationCode: 'CARDIO' }],
            credentials: [
              {
                id: '550e8400-e29b-41d4-a716-446655440188',
                docType: 'pmdc_license',
                fileName: 'Sample certificate.pdf',
                sizeBytes: 512,
                status: 'pending',
              },
            ],
          },
        });
      }
      return route.fulfill({
        json: {
          items: [
            {
              id: APP_UUID,
              userId: '550e8400-e29b-41d4-a716-446655440190',
              givenName: 'Tariq',
              familyName: 'Mahmood',
              category: 'physician',
              registrationAuthority: 'PMDC',
              registrationNumber: '54321-P',
              qualification: 'MBBS',
              verificationStatus: approvedStatus,
              credentials: [],
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
        },
      });
    });

    await page.route(/\/api\/proxy\/admin\/profile-change-requests/, async (route) => {
      const reqUrl = new URL(route.request().url());
      if (reqUrl.pathname.endsWith('/approve')) {
        pendingRequests = [];
        return route.fulfill({
          json: { success: true, data: { id: REQ_UUID, status: 'approved' } },
        });
      }
      if (reqUrl.pathname.endsWith('/reject')) {
        pendingRequests = [];
        return route.fulfill({
          json: { success: true, data: { id: REQ_UUID, status: 'rejected' } },
        });
      }
      return route.fulfill({ json: { success: true, data: pendingRequests } });
    });

    await page.route('**/api/proxy/admin/reference/practitioner-categories', (route) =>
      route.fulfill({ json: { success: true, data: categoriesState } })
    );
    await page.route(
      '**/api/proxy/admin/reference/practitioner-categories/*/capabilities',
      (route) => {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        categoriesState = categoriesState.map((cat) => ({
          ...cat,
          canPrescribeMedicines: Boolean(body.canPrescribeMedicines),
        }));
        return route.fulfill({ json: { success: true, data: categoriesState[0] } });
      }
    );
    await page.route('**/api/proxy/admin/reference/practitioner-categories/*/active', (route) => {
      const body = route.request().postDataJSON() as { active: boolean; reason: string };
      categoriesState = categoriesState.map((cat) => ({
        ...cat,
        active: Boolean(body.active),
      }));
      return route.fulfill({ json: { success: true, data: categoriesState[0] } });
    });

    await page.route(/\/api\/proxy\/admin\/payments/, (route) => {
      paymentHeaders = route.request().headers();
      return route.fulfill({
        json: {
          success: true,
          data: [
            {
              id: '550e8400-e29b-41d4-a716-446655440180',
              appointmentId: APPT_UUID,
              amountMinor: 150000,
              currency: 'PKR',
              method: 'pay_at_clinic',
              status: 'paid',
              checkoutReference: 'CHK-1001',
              paidAt: '2026-12-14T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
        },
      });
    });

    await signInFixture(page);

    // 1. /account: edit own name & revoke other active sessions + Axe light
    await page.goto('/account');
    await expect(page.getByText('Secondary Firefox Browser')).toBeVisible();
    await page.locator('#my-account-fullName').fill('Dr. Nadia Mansoor');
    await page.getByRole('button', { name: 'Save Name' }).click();
    await expect(page.getByText('Dr. Nadia Mansoor').first()).toBeVisible();

    // Test ConfirmDialog focus trap & initial focus on Cancel (U-26)
    await page.getByRole('button', { name: 'Sign out everywhere else' }).click();
    const cancelBtn = page.getByRole('button', { name: 'Cancel', exact: true });
    await expect(cancelBtn).toBeFocused();
    await page.keyboard.press('Tab');
    const stillInsideDialog = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]'))
    );
    expect(stillInsideDialog).toBe(true);
    await page.getByRole('button', { name: 'Sign out everywhere else' }).last().click();
    await expect(page.getByText('Secondary Firefox Browser')).toHaveCount(0);

    // 2. /admins: legacy "Name not set" + create without name fails inline
    await page.goto('/admins');
    await expect(page.getByText('Name not set')).toBeVisible();
    await page.getByRole('button', { name: 'Add Administrator' }).click();
    await page.locator('#create-admin-email').fill('new.admin@healthdastaan.local');
    await page.locator('#create-admin-password').fill('AdminSecure2026!');
    await page.getByRole('button', { name: 'Provision Account' }).click();
    await expect(page.getByText('Enter a name using 2 to 100 letters.').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();

    // 3. /verification: Approve disabled until checklist complete
    await page.goto('/verification');
    await page.getByRole('button', { name: /Inspect & Verify/i }).click();
    const approveBtn = page.getByRole('button', { name: 'Approve PMDC Credentials' });
    await expect(approveBtn).toBeDisabled();
    const certificate = page.getByRole('button', { name: /Sample certificate.pdf/i });
    await certificate.focus();
    await certificate.press('Enter');
    await expect(certificate).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Viewing: Sample certificate.pdf')).toBeVisible();
    await expect(approveBtn).toBeDisabled();
    const pmdcLink = page.getByRole('link', { name: /Search public PMDC register/i });
    await expect(pmdcLink).toHaveAttribute('target', '_blank');
    await page.locator('#check-pmdc-register').check();
    await page.locator('#check-cat-qual-match').check();
    await expect(approveBtn).toBeEnabled();
    await approveBtn.click();
    await expect.poll(() => pmdcCheckedOnServer).toBe(true);
    await expect.poll(() => approvedStatus).toBe('approved');

    // 4. /change-requests: approve with required note + masked old value
    await page.goto('/change-requests');
    await expect(page.getByRole('cell', { name: 'identity_number' })).toBeVisible();
    await page.getByRole('button', { name: 'Review' }).click();
    await expect(page.getByText(/Masked/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();
    await page
      .getByPlaceholder(/Enter mandatory review note/i)
      .fill('Verified against NADRA record copy');
    await page.getByRole('button', { name: 'Confirm Approve' }).click();
    await expect(page.getByRole('cell', { name: 'identity_number' })).toHaveCount(0);

    // 5. /categories: super_admin can edit capability and toggle active status with reason
    await page.goto('/categories');
    await expect(page.getByText('Active', { exact: true }).first()).toBeVisible();
    await page
      .getByRole('switch', { name: /Toggle active status for/i })
      .first()
      .click();
    await expect(
      page.getByText(/Disabling this category hides it from registration/i)
    ).toBeVisible();
    await page
      .getByPlaceholder(/Enter administrative reason/i)
      .fill('Temporarily pausing category for rollout');
    await page.getByRole('button', { name: 'Disable Category' }).click();
    await expect(page.getByText('Inactive', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Edit Capabilities' }).click();
    await page.getByRole('switch', { name: 'Toggle can prescribe medicines' }).click();
    await page.getByRole('button', { name: 'Review & Confirm Change' }).click();
    await page
      .getByPlaceholder(/Enter regulatory/i)
      .fill('Updated prescribing authorization per PMDC policy');
    await page.getByRole('button', { name: 'Save Capabilities' }).click();
    await expect(page.getByText('Restricted').first()).toBeVisible();

    // 6. /payments: read-only PKR table + Axe light & dark
    await page.goto('/payments');
    await expect(page.getByText('Rs 1,500')).toBeVisible();
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect.poll(() => paymentHeaders['x-background-request']).toBe('1');

    const axeLight = await new AxeBuilder({ page }).analyze();
    expect(
      axeLight.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.goto('/categories');
    const catHeading = page
      .getByRole('main')
      .getByRole('heading', { name: 'Practitioner Categories & Capabilities', exact: true });
    await expect(catHeading).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(11, 19, 30)');
    await expect(catHeading).toHaveCSS('color', 'rgb(241, 245, 249)');
    const axeDark = await new AxeBuilder({ page }).analyze();
    expect(
      axeDark.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);
  });

  test('verification_admin cannot access /payments or edit capabilities', async ({ page }) => {
    await enterPassword(page, 'verification.synthetic@healthdastaan.local');
    await enterTotp(page);
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();

    await expect(page.getByRole('link', { name: 'Payments' })).toHaveCount(0);

    await page.goto('/payments');
    await expect(page.getByText('Access Denied')).toBeVisible();

    await page.route('**/api/proxy/admin/reference/practitioner-categories', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: [
            {
              code: 'physician',
              display: 'Medical Doctor (MBBS / MD)',
              active: true,
              canPrescribeMedicines: true,
              canOrderLabTests: true,
              canRecordDiagnoses: true,
              canWriteClinicalNotes: true,
            },
          ],
        },
      })
    );
    await page.goto('/categories');
    await expect(page.getByText('Medical Doctor (MBBS / MD)')).toBeVisible();
    await expect(page.getByText('Active', { exact: true })).toBeVisible();
    await expect(page.getByRole('switch', { name: /Toggle active status/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edit Capabilities' })).toHaveCount(0);
  });

  test('14-minute warning modal and cross-tab idle sign-out to /login?reason=idle', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page1 = await context.newPage();
    const page2 = await context.newPage();

    await context.route('**/api/proxy/auth/session', (route) =>
      route.fulfill({
        json: { remainingSeconds: 45, idleRemainingSeconds: 45, maxAgeRemainingSeconds: 7000 },
      })
    );

    await signInFixture(page1);
    await page2.goto('/account');
    await expect(page2.getByRole('heading', { name: 'My Account', exact: true })).toBeVisible();

    await page1.clock.install();
    await page1.goto('/account');
    await page1.clock.runFor(1_000);
    await expect(page1.getByRole('heading', { name: 'My Account', exact: true })).toBeVisible();
    await page1.clock.runFor(31_000);

    await expect(page1.getByRole('heading', { name: 'Session expiring soon' })).toBeVisible();

    // Now simulate server idle expiration on session ping / poll -> signs out BOTH tabs
    await context.route('**/api/proxy/auth/session', (route) =>
      route.fulfill({
        status: 401,
        json: { errorCode: 'SESSION_IDLE_TIMEOUT', requestId: 'req-idle-tab' },
      })
    );
    await context.route('**/api/proxy/auth/me', (route) =>
      route.fulfill({
        status: 401,
        json: { errorCode: 'SESSION_IDLE_TIMEOUT', requestId: 'req-idle-tab' },
      })
    );

    await page1.getByRole('button', { name: 'Stay signed in' }).click();
    await expect(page1).toHaveURL(/\/login\?reason=idle$/);
    await expect(
      page1.getByText('You were signed out after 15 minutes without activity')
    ).toBeVisible();
    await expect(page2).toHaveURL(/\/login\?reason=idle$/);

    await context.close();
  });
});
