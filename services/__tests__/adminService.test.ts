import { describe, it, expect, beforeEach, vi } from 'vitest';
import { adminService } from '../adminService';
import * as apiClientModule from '../apiClient';

describe('adminService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('createAdmin sends exact CreateAdminDto payload with fullName and without forbidden properties', async () => {
    let capturedBody: string | undefined;

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/admin/admins' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          id: 'admin_123',
          email: 'haris.verification@healthdastaan.com',
          fullName: 'Dr. Haris Farooq',
          roles: ['support_admin'],
          isSuperAdmin: false,
          department: 'Clinical Operations Support',
          status: 'active',
          createdAt: '2026-11-01T12:00:00Z',
        };
      }
      return {};
    });

    const payload = {
      name: 'Dr. Haris Farooq',
      email: 'haris.verification@healthdastaan.com',
      temporaryPassword: 'AdminSecure2026!',
      role: 'support_admin' as const,
      department: 'Clinical Operations Support',
      privileges: ['VIEW_USERS', 'SUSPEND_USERS'],
      phoneNumber: '+92 300 1234567',
    };

    const admin = await adminService.createAdmin(payload);

    expect(capturedBody).toBeDefined();
    const parsed = JSON.parse(capturedBody!);

    // Must match backend CreateAdminDto precisely
    expect(parsed).toEqual({
      email: 'haris.verification@healthdastaan.com',
      password: 'AdminSecure2026!',
      fullName: 'Dr. Haris Farooq',
      roles: ['support_admin'],
      isSuperAdmin: false,
      department: 'Clinical Operations Support',
      phone: '+923001234567',
    });

    // Extraneous frontend-only properties must NOT be sent (forbidNonWhitelisted compliance)
    expect(parsed.name).toBeUndefined();
    expect(parsed.temporaryPassword).toBeUndefined();
    expect(parsed.privileges).toBeUndefined();
    expect(parsed.phoneNumber).toBeUndefined();

    // Returned normalized model
    expect(admin.id).toBe('admin_123');
    expect(admin.name).toBe('Dr. Haris Farooq');
    expect(admin.email).toBe('haris.verification@healthdastaan.com');
    expect(admin.role).toBe('support_admin');
  });

  it('createAdmin omits invalid or empty phone to avoid E.164 regex rejection', async () => {
    let capturedBody: string | undefined;

    vi.spyOn(apiClientModule, 'apiClient').mockImplementation(async (endpoint, options) => {
      if (endpoint === '/admin/admins' && options?.method === 'POST') {
        capturedBody = options.body as string;
        return {
          id: 'admin_456',
          email: 'sarah.compliance@healthdastaan.com',
          fullName: 'Sarah Compliance',
          roles: ['compliance_admin'],
          department: 'Legal',
        };
      }
      return {};
    });

    await adminService.createAdmin({
      fullName: 'Sarah Compliance',
      email: 'sarah.compliance@healthdastaan.com',
      temporaryPassword: 'AdminPassword2026!',
      role: 'compliance_admin',
      department: 'Legal',
      privileges: [],
      phoneNumber: '', // Empty phone
    });

    const parsed = JSON.parse(capturedBody!);
    expect(parsed.phone).toBeUndefined();
    expect(parsed.fullName).toBe('Sarah Compliance');
    expect(parsed.roles).toEqual(['compliance_admin']);
  });

  it('getAdmins correctly maps backend roster with nested adminProfile', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce([
      {
        id: 'adm_01',
        email: 'superadmintest@healthdastaan.com',
        fullName: 'Super Administrator',
        adminProfile: {
          isSuperAdmin: true,
          roles: ['super_admin', 'support_admin'],
          department: 'Executive Governance',
        },
        createdAt: '2026-10-28T08:00:00Z',
      },
    ]);

    const admins = await adminService.getAdmins();
    expect(admins).toHaveLength(1);
    expect(admins[0].name).toBe('Super Administrator');
    expect(admins[0].role).toBe('super_admin');
    expect(admins[0].department).toBe('Executive Governance');
  });
});
