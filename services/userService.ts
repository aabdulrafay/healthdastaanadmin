import { User, UserFilterParams, UserRole, UserStatus, VerificationStatus } from '@/types/user';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawUserItem {
  id: string;
  email?: string;
  phone?: string;
  role: 'patient' | 'practitioner' | 'admin' | 'both';
  status: UserStatus;
  nationalityCode?: string;
  blockedReason?: string | null;
  blockedAt?: string | null;
  createdAt?: string;
  lastLoginAt?: string;
  patient?: {
    id?: string;
    givenName?: string;
    familyName?: string;
  } | null;
  practitioner?: {
    id?: string;
    givenName?: string;
    familyName?: string;
    registrationNumber?: string;
    category?: string;
    verified?: boolean;
    verificationStatus?: string;
  } | null;
  fullName?: string;
  activeSessionsCount?: number;
}

interface BackendUserListResponse {
  items?: RawUserItem[];
  users?: User[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  total?: number;
}

function normalizeUser(item: RawUserItem): User {
  const firstName =
    item.patient?.givenName ||
    item.practitioner?.givenName ||
    item.fullName?.split(' ')[0] ||
    'User';
  const lastName =
    item.patient?.familyName ||
    item.practitioner?.familyName ||
    item.fullName?.split(' ').slice(1).join(' ') ||
    '';
  const fullName = item.fullName || `${firstName} ${lastName}`.trim() || item.email || item.id;
  const rawItem = item as RawUserItem & {
    adminProfile?: unknown;
    _count?: { refreshTokens?: number };
  };
  let role: UserRole = 'patient';
  if (item.patient && item.practitioner) {
    role = 'both';
  } else if (item.practitioner || item.role === 'practitioner') {
    role = 'practitioner';
  } else if (item.role === 'admin' || Boolean(rawItem.adminProfile)) {
    role = 'admin';
  } else {
    role = 'patient';
  }

  const verificationStatus: VerificationStatus =
    role === 'practitioner' || role === 'both'
      ? item.practitioner?.verificationStatus === 'approved'
        ? 'verified'
        : item.practitioner?.verificationStatus === 'rejected'
          ? 'rejected'
          : 'pending'
      : role === 'admin'
        ? 'verified'
        : 'unverified';

  // Authoritative server-side active session count
  let activeSessionsCount = 0;
  if (item.status === 'blocked' || item.status === 'suspended') {
    activeSessionsCount = 0;
  } else if (typeof item.activeSessionsCount === 'number') {
    activeSessionsCount = item.activeSessionsCount;
  } else if (typeof rawItem._count?.refreshTokens === 'number') {
    activeSessionsCount = rawItem._count.refreshTokens;
  } else {
    activeSessionsCount = 0;
  }

  return {
    id: item.id,
    patientId: item.patient?.id || rawItem.patient?.id || undefined,
    firstName,
    lastName,
    fullName,
    email: item.email || '',
    phone: item.phone || '',
    role,
    status: item.status,
    verificationStatus,
    pmdcNumber: item.practitioner?.registrationNumber,
    specialization: item.practitioner?.category,
    activeSessionsCount,
    createdAt: item.createdAt || new Date().toISOString(),
    lastActiveAt: item.lastLoginAt || new Date().toISOString(),
    blockedReason: item.blockedReason || undefined,
    blockedAt: item.blockedAt || undefined,
  };
}

export const userService = {
  async getUsers(
    params: UserFilterParams = {}
  ): Promise<{ users: User[]; total: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.role && params.role !== 'all') query.set('role', params.role);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const res = await apiClient<BackendUserListResponse>(`/admin/users?${query.toString()}`);
    const limit = params.limit ?? 20;

    if (res && Array.isArray(res.items)) {
      const users = res.items.map(normalizeUser);
      const total = res.meta?.total ?? users.length;
      return {
        users,
        total,
        totalPages: res.meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / limit)),
      };
    }

    if (res && Array.isArray(res.users)) {
      const total = res.total ?? res.users.length;
      return {
        users: res.users,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    }

    throw new Error('The service returned an unexpected response.');
  },

  async getUserById(id: string): Promise<User | null> {
    const res = await apiClient<unknown>(`/admin/users/${id}`);
    if (!res) return null;
    const raw = unwrapData<RawUserItem>(res, 'user');
    return isRecord(raw) ? normalizeUser(raw) : null;
  },

  async updateUserStatus(
    id: string,
    status: UserStatus,
    reason?: string,
    _suspendedUntil?: string
  ): Promise<User> {
    const res = await apiClient<unknown>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    });
    const raw = unwrapData<RawUserItem>(res, 'user');
    return isRecord(raw) ? normalizeUser(raw) : normalizeUser({ id, role: 'patient', status });
  },

  async revokeAllUserSessions(id: string): Promise<{ success: boolean; revokedCount: number }> {
    const res = await apiClient<{ message: string; revokedCount: number }>(
      `/admin/users/${id}/revoke-tokens`,
      { method: 'POST' }
    );
    return { success: true, revokedCount: res.revokedCount ?? 1 };
  },
};
