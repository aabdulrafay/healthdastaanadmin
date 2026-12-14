import { AdminAccount, CreateAdminPayload, UpdateAdminPayload } from '@/types/admin';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawBackendAdmin {
  id: string;
  email: string;
  fullName?: string;
  name?: string;
  roles?: string[];
  role?: string;
  additionalRoles?: string[];
  isSuperAdmin?: boolean;
  department?: string;
  status?: 'active' | 'suspended' | 'blocked' | 'locked' | 'deactivated';
  createdAt?: string;
  phoneNumber?: string;
  phone?: string;
  adminProfile?: {
    id?: string;
    fullName?: string | null;
    roles?: string[];
    isSuperAdmin?: boolean;
    department?: string;
  };
}

function normalizeAdmin(raw: RawBackendAdmin): AdminAccount {
  const profile = raw.adminProfile;
  const roles =
    profile?.roles && profile.roles.length > 0
      ? profile.roles
      : raw.roles && raw.roles.length > 0
        ? raw.roles
        : raw.role
          ? [raw.role]
          : [];

  const isSuper = profile?.isSuperAdmin ?? raw.isSuperAdmin ?? roles.includes('super_admin');

  const primaryRole = (roles.find((r) => r !== 'admin') ||
    (isSuper ? 'super_admin' : 'support_admin')) as AdminAccount['role'];

  const additionalRoles = roles.filter(
    (r) => r !== primaryRole && r !== 'admin'
  ) as AdminAccount['role'][];

  const resolvedName = (profile?.fullName || raw.fullName || raw.name || '').trim();
  const fullName = resolvedName || 'Name not set';
  const isDeactivated =
    raw.status === 'suspended' || raw.status === 'blocked' || raw.status === 'deactivated';

  return {
    id: raw.id,
    name: fullName,
    fullName,
    email: raw.email,
    role: primaryRole,
    additionalRoles,
    department: profile?.department || raw.department || 'Governance',
    status: isDeactivated ? 'deactivated' : 'active',
    privileges: roles.length > 0 ? roles : [primaryRole, ...additionalRoles],
    createdAt: raw.createdAt || new Date().toISOString(),
    phoneNumber: raw.phone || raw.phoneNumber,
    phone: raw.phone || raw.phoneNumber,
  };
}

export const adminService = {
  async getAdmins(): Promise<AdminAccount[]> {
    const res = await apiClient<
      | RawBackendAdmin[]
      | { admins?: RawBackendAdmin[]; items?: RawBackendAdmin[] }
      | RawBackendAdmin
    >('/admin/admins');

    if (Array.isArray(res)) {
      return res.map(normalizeAdmin);
    }
    if (res && typeof res === 'object') {
      if ('admins' in res && Array.isArray(res.admins)) {
        return res.admins.map(normalizeAdmin);
      }
      if ('items' in res && Array.isArray(res.items)) {
        return res.items.map(normalizeAdmin);
      }
      if ('id' in res) {
        return [normalizeAdmin(res as RawBackendAdmin)];
      }
    }
    throw new Error('The service returned an unexpected response.');
  },

  async createAdmin(
    payload: CreateAdminPayload,
    _creatorName = 'Super Admin'
  ): Promise<AdminAccount> {
    const roles =
      payload.additionalRoles && payload.additionalRoles.length > 0
        ? [payload.role, ...payload.additionalRoles]
        : [payload.role];

    const fullName = (payload.fullName || payload.name || '').trim();
    const email = payload.email.trim().toLowerCase();
    const password = (payload.password || payload.temporaryPassword || '').trim();
    const isSuperAdmin =
      payload.isSuperAdmin !== undefined
        ? payload.isSuperAdmin
        : payload.role === 'super_admin' || roles.includes('super_admin');
    const department = (payload.department || 'Clinical Operations Support').trim();

    // Whitelisted CreateAdminDto wire format:
    // email, password, fullName, roles, isSuperAdmin, department, phone (optional)
    const bodyPayload: Record<string, unknown> = {
      email,
      password,
      fullName,
      roles,
      isSuperAdmin,
      department,
    };

    const rawPhone = payload.phone || payload.phoneNumber;
    if (rawPhone && rawPhone.trim()) {
      const sanitizedPhone = rawPhone.replace(/[\s-]/g, '');
      if (/^(\+?[1-9]\d{7,14}|03\d{9})$/.test(sanitizedPhone)) {
        bodyPayload.phone = sanitizedPhone;
      }
    }

    const res = await apiClient<unknown>('/admin/admins', {
      method: 'POST',
      body: JSON.stringify(bodyPayload),
    });

    const raw = unwrapData<RawBackendAdmin>(res, 'admin');
    return normalizeAdmin(isRecord(raw) ? raw : (raw as RawBackendAdmin));
  },

  async updateAdmin(id: string, payload: UpdateAdminPayload): Promise<AdminAccount> {
    const roles = payload.role
      ? payload.additionalRoles && payload.additionalRoles.length > 0
        ? [payload.role, ...payload.additionalRoles]
        : [payload.role]
      : undefined;

    // Whitelisted UpdateAdminDto wire format: fullName?, roles?, isSuperAdmin?, department?
    const bodyPayload: Record<string, unknown> = {};

    const fullName = (payload.fullName || payload.name || '').trim();
    if (fullName) {
      bodyPayload.fullName = fullName;
    }

    if (roles && roles.length > 0) {
      bodyPayload.roles = roles;
    }

    if (payload.isSuperAdmin !== undefined) {
      bodyPayload.isSuperAdmin = payload.isSuperAdmin;
    } else if (payload.role !== undefined) {
      bodyPayload.isSuperAdmin = payload.role === 'super_admin';
    }

    if (payload.department && payload.department.trim()) {
      bodyPayload.department = payload.department.trim();
    }

    if (payload.status) {
      bodyPayload.status = payload.status;
    }

    const res = await apiClient<unknown>(`/admin/admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(bodyPayload),
    });

    const raw = unwrapData<RawBackendAdmin>(res, 'admin');
    return normalizeAdmin(isRecord(raw) ? raw : (raw as RawBackendAdmin));
  },

  async deleteAdmin(id: string): Promise<void> {
    await apiClient(`/admin/admins/${id}`, { method: 'DELETE' });
  },

  async deactivateAdmin(id: string): Promise<AdminAccount> {
    return this.updateAdmin(id, { status: 'deactivated' });
  },

  async activateAdmin(id: string): Promise<AdminAccount> {
    return this.updateAdmin(id, { status: 'active' });
  },

  async revokeAdminSessions(id: string, reason: string): Promise<{ revokedCount: number }> {
    return apiClient<{ revokedCount: number }>(
      `/admin/admins/${encodeURIComponent(id)}/sessions/revoke`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      }
    );
  },
};
