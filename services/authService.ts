import { storage } from '@/lib/storage';
import { AdminRole, AdminUser, LoginCredentials } from '@/types/auth';
import { apiClient } from './apiClient';

const VALID_ADMIN_ROLES: AdminRole[] = [
  'super_admin',
  'verification_admin',
  'support_admin',
  'compliance_admin',
  'api_control_admin',
];

function mapRawRoles(
  roles: string[]
): { primaryRole: AdminRole; additionalRoles: AdminRole[] } | null {
  const lower = roles.map((r) => String(r).toLowerCase());
  const mappedSpecific = lower.filter((r) =>
    VALID_ADMIN_ROLES.includes(r as AdminRole)
  ) as AdminRole[];
  if (mappedSpecific.length > 0) {
    return {
      primaryRole: mappedSpecific[0],
      additionalRoles: mappedSpecific.slice(1),
    };
  }
  return null;
}

interface BackendUserPayload {
  id: string;
  roles?: string[];
  role?: string;
  email?: string | { address?: string };
  phone?: string;
  fullName?: string | null;
  name?: string | null;
  givenName?: string;
  familyName?: string;
  adminProfile?: {
    fullName?: string | null;
    department?: string | null;
  } | null;
  status?: string;
  department?: string;
  createdAt?: string;
  mustChangePassword?: boolean;
  organizations?: AdminUser['organizations'];
}

export interface AdminSessionItem {
  id: string;
  device: string | null;
  createdAt: string;
  lastActiveAt: string;
  current: boolean;
}

function toAdminUser(raw: BackendUserPayload, fallbackEmail = ''): AdminUser {
  const roles: string[] = Array.isArray(raw.roles) ? raw.roles : raw.role ? [raw.role] : [];

  const resolved = mapRawRoles(roles);
  if (!resolved) {
    throw new Error(
      'Access Denied: This account lacks administrative credentials for the HealthDastaan Admin Portal.'
    );
  }

  const email =
    typeof raw.email === 'string'
      ? raw.email
      : typeof raw.email === 'object' && raw.email?.address
        ? raw.email.address
        : fallbackEmail;

  const rawFullName =
    (typeof raw.adminProfile?.fullName === 'string' && raw.adminProfile.fullName.trim()) ||
    (typeof raw.fullName === 'string' && raw.fullName.trim()) ||
    (typeof raw.name === 'string' && raw.name.trim()) ||
    (raw.givenName ? `${raw.givenName} ${raw.familyName || ''}`.trim() : '');
  const name = rawFullName || 'Name not set';

  return {
    id: raw.id,
    name,
    email,
    role: resolved.primaryRole,
    additionalRoles: resolved.additionalRoles,
    department: raw.adminProfile?.department || raw.department || 'Not provided',
    createdAt: raw.createdAt || '',
    lastLoginAt: new Date().toISOString(),
    mustChangePassword: Boolean(raw.mustChangePassword),
    organizations: raw.organizations,
  };
}

export const authService = {
  async beginLogin({
    email,
    password,
  }: LoginCredentials): Promise<{ mfaRequired: true; enrolled: boolean }> {
    const result = await apiClient<{ mfaRequired: boolean; enrolled: unknown }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: email.trim().toLowerCase(), password }),
      skipAuth: true,
    });
    if (result.mfaRequired !== true || typeof result.enrolled !== 'boolean') {
      throw new Error('Sign-in could not be completed.');
    }
    return { mfaRequired: true, enrolled: result.enrolled };
  },

  async getCurrentUser(): Promise<AdminUser | null> {
    try {
      const res = await apiClient<BackendUserPayload | { user: AdminUser }>('/auth/me', {
        skipAuth: true,
      });

      if (res && 'user' in res && res.user) {
        storage.setUser(res.user);
        return res.user;
      }

      if (res && 'id' in res && res.id) {
        const mapped = toAdminUser(res);
        storage.setUser(mapped);
        return mapped;
      }
    } catch {
      storage.clearAll();
      return null;
    }
    storage.clearAll();
    return null;
  },

  async logout(): Promise<void> {
    try {
      await apiClient('/auth/logout', {
        method: 'POST',
        skipAuth: true,
      }).catch(() => {});
    } finally {
      storage.clearAll();
    }
  },

  async updateMyName(fullName: string): Promise<AdminUser> {
    const res = await apiClient<BackendUserPayload>('/admin/me/name', {
      method: 'PATCH',
      body: JSON.stringify({ fullName }),
    });
    const mapped = toAdminUser(res);
    storage.setUser(mapped);
    return mapped;
  },

  async getSessions(): Promise<AdminSessionItem[]> {
    const res = await apiClient<AdminSessionItem[] | { data?: AdminSessionItem[] }>(
      '/auth/sessions'
    );
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.data)) return res.data;
    return [];
  },

  async revokeSession(sessionId: string): Promise<{ revokedCount: number }> {
    return apiClient<{ revokedCount: number }>(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  async signOutOtherSessions(): Promise<{ revokedCount: number }> {
    return apiClient<{ revokedCount: number }>('/auth/sessions/sign-out-others', {
      method: 'POST',
    });
  },
};
