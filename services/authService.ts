import { storage } from '@/lib/storage';
import { AdminRole, AdminUser, AuthResponse, LoginCredentials } from '@/types/auth';
import { apiClient, ApiError } from './apiClient';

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
  if (lower.includes('admin')) {
    return { primaryRole: 'super_admin', additionalRoles: [] };
  }
  return null;
}

interface BackendUserPayload {
  id: string;
  roles?: string[];
  role?: string;
  email?: string | { address?: string };
  phone?: string;
  fullName?: string;
  givenName?: string;
  familyName?: string;
  status?: string;
  department?: string;
  createdAt?: string;
  mustChangePassword?: boolean;
  organizations?: AdminUser['organizations'];
}

interface BackendAuthResponse {
  user: BackendUserPayload;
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

  const name =
    typeof raw.fullName === 'string' && raw.fullName.trim()
      ? raw.fullName.trim()
      : raw.givenName
        ? `${raw.givenName} ${raw.familyName || ''}`.trim()
        : email || 'Administrator';

  return {
    id: raw.id,
    name,
    email,
    role: resolved.primaryRole,
    additionalRoles: resolved.additionalRoles,
    department: raw.department || 'Not provided',
    createdAt: raw.createdAt || '',
    lastLoginAt: new Date().toISOString(),
    mustChangePassword: Boolean(raw.mustChangePassword),
    organizations: raw.organizations,
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const emailLower = credentials.email.trim().toLowerCase();

    try {
      const result = await apiClient<BackendAuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: emailLower,
          password: credentials.password,
          platform: 'web',
        }),
        skipAuth: true,
      });

      if (result && result.user) {
        const adminUser = toAdminUser(result.user, emailLower);
        storage.setUser(adminUser);

        return {
          user: adminUser,
          tokens: {
            accessToken: '',
            refreshToken: '',
            expiresIn: 900,
          },
          message: 'Authenticated successfully via BFF.',
        };
      }
    } catch (networkOrApiError: unknown) {
      if (
        networkOrApiError instanceof Error &&
        networkOrApiError.message.includes('Access Denied')
      ) {
        throw networkOrApiError;
      }

      if (networkOrApiError instanceof ApiError && networkOrApiError.status === 403) {
        throw new Error(
          networkOrApiError.message ||
            'Access Denied: This account lacks administrative credentials.'
        );
      }

      if (networkOrApiError instanceof ApiError && networkOrApiError.status === 429) {
        throw new Error(
          'Too many login attempts. For security reasons, please wait a few minutes before trying again.'
        );
      }

      if (networkOrApiError instanceof ApiError && networkOrApiError.status === 423) {
        throw new Error(
          'Account is temporarily locked due to multiple failed login attempts. Please try again later.'
        );
      }

      throw new Error('Invalid administrator email or password.');
    }

    throw new Error('Invalid administrator email or password.');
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
};
