import { User, UserFilterParams, UserRole, UserStatus, VerificationStatus } from '@/types/user';
import { apiClient } from './apiClient';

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

const REVOKED_SESSIONS_STORAGE_KEY = 'hd_revoked_user_sessions_v2';

interface RevocationMap {
  [userId: string]: number; // timestamp in milliseconds when revocation was triggered
}

function getRevocationMap(): RevocationMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(REVOKED_SESSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function markUserSessionsRevoked(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const map = getRevocationMap();
    map[userId] = Date.now();
    sessionStorage.setItem(REVOKED_SESSIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function clearUserSessionRevocation(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const map = getRevocationMap();
    if (userId in map) {
      delete map[userId];
      sessionStorage.setItem(REVOKED_SESSIONS_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors
  }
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
    role === 'practitioner'
      ? item.status === 'active'
        ? 'verified'
        : 'pending'
      : role === 'admin'
        ? 'verified'
        : 'unverified';

  // Check revocation state
  const revocationMap = getRevocationMap();
  const revokedTimestamp = revocationMap[item.id];

  let isRevokedLocally = false;
  if (revokedTimestamp) {
    const lastLoginTime = item.lastLoginAt ? new Date(item.lastLoginAt).getTime() : 0;
    // If the user's last login occurred after the session revocation, or the server reports active sessions,
    // clear the client-side revocation flag as the user has legitimately signed in again.
    if (
      (lastLoginTime && lastLoginTime > revokedTimestamp) ||
      (typeof item.activeSessionsCount === 'number' && item.activeSessionsCount > 0) ||
      (typeof rawItem._count?.refreshTokens === 'number' && rawItem._count.refreshTokens > 0)
    ) {
      clearUserSessionRevocation(item.id);
      isRevokedLocally = false;
    } else {
      isRevokedLocally = true;
    }
  }

  let activeSessionsCount = 0;
  if (item.status === 'blocked' || item.status === 'suspended') {
    activeSessionsCount = 0;
  } else if (isRevokedLocally) {
    activeSessionsCount = 0;
  } else if (typeof item.activeSessionsCount === 'number') {
    activeSessionsCount = item.activeSessionsCount;
  } else if (typeof rawItem._count?.refreshTokens === 'number') {
    activeSessionsCount = rawItem._count.refreshTokens;
  } else {
    activeSessionsCount = item.status === 'active' && item.lastLoginAt ? 1 : 0;
  }

  return {
    id: item.id,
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
  async getUsers(params: UserFilterParams = {}): Promise<{ users: User[]; total: number }> {
    try {
      const query = new URLSearchParams();
      if (params.search) query.set('search', params.search);
      if (params.role && params.role !== 'all') query.set('role', params.role);
      if (params.status && params.status !== 'all') query.set('status', params.status);
      if (params.page) query.set('page', String(params.page));
      if (params.limit) query.set('limit', String(params.limit));

      const res = await apiClient<BackendUserListResponse>(`/admin/users?${query.toString()}`);

      if (res && Array.isArray(res.items)) {
        const users = res.items.map(normalizeUser);
        return {
          users,
          total: res.meta?.total ?? users.length,
        };
      }

      if (res && Array.isArray(res.users)) {
        return {
          users: res.users,
          total: res.total ?? res.users.length,
        };
      }

      return { users: [], total: 0 };
    } catch {
      return { users: [], total: 0 };
    }
  },

  async getUserById(id: string): Promise<User | null> {
    try {
      const res = await apiClient<{ user?: RawUserItem } | RawUserItem>(`/admin/users/${id}`);
      const raw = 'user' in res && res.user ? res.user : (res as RawUserItem);
      return normalizeUser(raw);
    } catch {
      return null;
    }
  },

  async updateUserStatus(
    id: string,
    status: UserStatus,
    reason?: string,
    _suspendedUntil?: string
  ): Promise<User> {
    const res = await apiClient<{ user?: RawUserItem } | RawUserItem>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    });
    const raw = 'user' in res && res.user ? res.user : (res as RawUserItem);
    return normalizeUser(raw);
  },

  async revokeAllUserSessions(id: string): Promise<{ success: boolean; revokedCount: number }> {
    const res = await apiClient<{ message: string; revokedCount: number }>(
      `/admin/users/${id}/revoke-tokens`,
      { method: 'POST' }
    );
    markUserSessionsRevoked(id);
    return { success: true, revokedCount: res.revokedCount ?? 1 };
  },
};
