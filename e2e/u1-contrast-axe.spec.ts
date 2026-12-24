import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { signInFixture } from './admin-session';

const captureStage = process.env.U1_CAPTURE_STAGE; // "before" | "after"
const captureDir =
  process.env.U1_CAPTURE_DIR ||
  path.resolve(__dirname, '../../healthdastaanbackend/docs/05-quality/reports/ui-review/u1');
const auditOnly = process.env.U1_AUDIT_ONLY === '1';

async function captureIfRequested(
  page: import('@playwright/test').Page,
  name: string,
  theme: string
) {
  if (!captureStage) return;
  fs.mkdirSync(captureDir, { recursive: true });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter((img) => {
          const style = window.getComputedStyle(img);
          return style.display !== 'none' && style.visibility !== 'hidden';
        })
        .map(
          (img) =>
            img.complete ||
            new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
        )
    );
  });
  const filePath = path.join(captureDir, `admin-${captureStage}-${name}-en-${theme}.png`);
  await page.screenshot({ path: filePath, fullPage: true, animations: 'disabled' });
}

async function setupAdminFixtures(page: import('@playwright/test').Page) {
  await page.route('**/api/proxy/auth/me', (route) =>
    route.fulfill({
      json: {
        id: '629568d8-6b55-43d4-a977-98d8db237b37',
        email: 'admin.synthetic@healthdastaan.local',
        fullName: 'Synthetic Administrator',
        role: 'super_admin',
        roles: ['admin', 'super_admin'],
        department: 'Executive Governance',
      },
    })
  );
  await page.route('**/api/proxy/auth/sessions', (route) =>
    route.fulfill({
      json: [
        {
          id: '550e8400-e29b-41d4-a716-446655440104',
          device: 'Chrome on Windows 11',
          createdAt: '2026-12-14T08:00:00.000Z',
          lastActiveAt: '2026-12-14T12:00:00.000Z',
          current: true,
        },
      ],
    })
  );
  await page.route('**/api/proxy/admin/users**', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: '550e8400-e29b-41d4-a716-446655440201',
            email: 'patient.ayesha@healthdastaan.local',
            phone: '+923001234567',
            roles: ['patient'],
            status: 'active',
            createdAt: '2026-12-10T10:00:00.000Z',
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    })
  );
  await page.route(/\/api\/proxy\/admin\/practitioners/, (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: '550e8400-e29b-41d4-a716-446655440101',
            userId: '550e8400-e29b-41d4-a716-446655440190',
            givenName: 'Tariq',
            familyName: 'Mahmood',
            category: 'physician',
            registrationAuthority: 'PMDC',
            registrationNumber: '54321-P',
            qualification: 'MBBS',
            verificationStatus: 'pending',
            credentials: [],
          },
        ],
        meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
      },
    })
  );
  await page.route('**/api/proxy/admin/profile-change-requests**', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440102',
            userId: '550e8400-e29b-41d4-a716-446655440199',
            role: 'practitioner',
            field: 'identity_number',
            newValue: null,
            valueProvided: true,
            reason: 'Updated NADRA CNIC spelling',
            createdAt: '2026-12-12T10:00:00.000Z',
          },
        ],
      },
    })
  );
  await page.route('**/api/proxy/reference/practitioner-categories', (route) =>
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
  await page.route('**/api/proxy/admin/payments**', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440180',
            appointmentId: '550e8400-e29b-41d4-a716-446655440105',
            amountMinor: 150000,
            currency: 'PKR',
            method: 'pay_at_clinic',
            status: 'paid',
            provider: 'mock',
            providerReference: 'MOCK-PAY-001',
            createdAt: '2026-12-14T10:00:00.000Z',
            paidAt: '2026-12-14T10:05:00.000Z',
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    })
  );
  await page.route('**/api/proxy/admin/organizations**', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: '550e8400-e29b-41d4-a716-446655440301',
            name: 'City Care Clinic',
            type: 'clinic',
            status: 'verified',
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    })
  );
  await page.route('**/api/proxy/admin/admins**', (route) =>
    route.fulfill({
      json: [
        {
          id: '550e8400-e29b-41d4-a716-446655440106',
          email: 'legacy.ops@healthdastaan.local',
          fullName: null,
          roles: ['support_admin'],
          department: 'Support',
          status: 'active',
          createdAt: '2026-11-01T10:00:00.000Z',
        },
      ],
    })
  );
  await page.route('**/api/proxy/admin/feature-flags**', (route) =>
    route.fulfill({
      json: [
        {
          key: 'appointments',
          description: 'Enable appointment scheduling and bookings',
          enabled: true,
          updatedAt: '2026-12-14T08:00:00.000Z',
        },
      ],
    })
  );
  await page.route('**/api/proxy/admin/audit-logs**', (route) =>
    route.fulfill({
      json: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } },
    })
  );
  await page.route('**/api/proxy/identity/**', (route) =>
    route.fulfill({
      json: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } },
    })
  );
}

const adminRoutes = [
  { name: 'dashboard', path: '/' },
  { name: 'users', path: '/users' },
  { name: 'verification', path: '/verification' },
  { name: 'change-requests', path: '/change-requests' },
  { name: 'categories', path: '/categories' },
  { name: 'payments', path: '/payments' },
  { name: 'organizations', path: '/organizations' },
  { name: 'audit-logs', path: '/audit-logs' },
  { name: 'admins', path: '/admins' },
  { name: 'account', path: '/account' },
  { name: 'feature-flags', path: '/feature-flags' },
  { name: 'security', path: '/security' },
  { name: 'identity', path: '/identity' },
] as const;

test.describe('U1 Admin contrast and visual audit @axe', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`@axe login page (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.addInitScript((pref) => localStorage.setItem('hd_admin_theme', pref), theme);
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      await captureIfRequested(page, 'login', theme);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const contrastOrSerious = results.violations.filter(
        (v) => v.id === 'color-contrast' || v.impact === 'serious' || v.impact === 'critical'
      );
      if (contrastOrSerious.length > 0) {
        console.log(
          `[AXE VIOLATION] admin login (${theme}):`,
          JSON.stringify(
            contrastOrSerious.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                failureSummary: n.failureSummary,
              })),
            })),
            null,
            2
          )
        );
      }
      if (!auditOnly) {
        expect(contrastOrSerious).toEqual([]);
      }
    });

    test(`@axe all authenticated admin pages (${theme})`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.addInitScript((pref) => localStorage.setItem('hd_admin_theme', pref), theme);
      await signInFixture(page);
      await setupAdminFixtures(page);

      const allViolations: Array<{ route: string; id: string; impact: string; nodes: unknown[] }> =
        [];

      for (const route of adminRoutes) {
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(300);
        await captureIfRequested(page, route.name, theme);
        const undersized = await page
          .locator(
            'button:visible,select:visible,input[type="checkbox"]:visible,[role="tab"]:visible,[role="switch"]:visible'
          )
          .evaluateAll((elements) =>
            elements
              .filter(
                (element) =>
                  element instanceof HTMLElement &&
                  (element.offsetHeight < 44 || element.offsetWidth < 44)
              )
              .map((element) => element.tagName + '#' + element.id)
          );
        expect(undersized, route.name).toEqual([]);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        for (const v of results.violations) {
          if (v.id === 'color-contrast' || v.impact === 'serious' || v.impact === 'critical') {
            allViolations.push({
              route: route.path,
              id: v.id,
              impact: v.impact ?? 'unknown',
              nodes: v.nodes.map((n) => ({
                target: n.target,
                failureSummary: n.failureSummary,
              })),
            });
          }
        }
      }

      if (allViolations.length > 0) {
        console.log(
          `[AXE VIOLATIONS] admin authenticated (${theme}):`,
          JSON.stringify(allViolations, null, 2)
        );
      }
      if (!auditOnly) {
        expect(allViolations).toEqual([]);
      }
    });
  }
});
