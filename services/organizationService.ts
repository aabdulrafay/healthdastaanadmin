import {
  Organization,
  OrganizationFilterParams,
  OrganizationMember,
  OrganizationApiClient,
  OrganizationStatus,
  OrganizationType,
  StaffRole,
  UpdateOrganizationStatusPayload,
} from '@/types/organization';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawBackendMember {
  id: string;
  organizationId?: string;
  organization_id?: string;
  userId?: string;
  user_id?: string;
  staffRole?: string;
  staff_role?: string;
  role?: string;
  status?: string;
  createdAt?: string;
  created_at?: string;
  user?: {
    id?: string;
    fullName?: string;
    givenName?: string;
    familyName?: string;
    email?: string;
    phone?: string;
  };
}

interface RawBackendApiClient {
  id: string;
  organizationId?: string;
  organization_id?: string;
  name: string;
  clientId?: string;
  client_id?: string;
  status?: 'active' | 'suspended' | 'revoked';
  isRevoked?: boolean;
  is_revoked?: boolean;
  revokedAt?: string | null;
  revoked_at?: string | null;
  suspendedAt?: string | null;
  suspendedReason?: string | null;
  createdAt?: string;
  created_at?: string;
}

interface RawBackendOrganization {
  id: string;
  name: string;
  typeCode?: OrganizationType;
  type_code?: OrganizationType;
  status: OrganizationStatus;
  officialEmail?: string;
  official_email?: string;
  email?: string;
  phone?: string;
  address?: string;
  registrationNumber?: string;
  registration_number?: string;
  isIndividual?: boolean;
  is_individual?: boolean;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  rejectionReason?: string;
  rejection_reason?: string;
  members?: RawBackendMember[];
  organization_members?: RawBackendMember[];
  apiClients?: RawBackendApiClient[];
  api_clients?: RawBackendApiClient[];
  _count?: {
    members?: number;
    apiClients?: number;
    api_clients?: number;
  };
}

interface BackendOrganizationListResponse {
  items?: RawBackendOrganization[];
  organizations?: RawBackendOrganization[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  total?: number;
}

function normalizeMember(raw: RawBackendMember): OrganizationMember {
  const user = raw.user;
  const fullName =
    user?.fullName ||
    (user?.givenName && user?.familyName ? `${user.givenName} ${user.familyName}`.trim() : '') ||
    user?.email ||
    'Member';

  const staffRole: StaffRole =
    raw.staffRole === 'owner' || raw.staff_role === 'owner' || raw.role === 'owner'
      ? 'owner'
      : raw.staffRole === 'admin' || raw.staff_role === 'admin' || raw.role === 'admin'
        ? 'admin'
        : 'staff';

  return {
    id: raw.id,
    organizationId: raw.organizationId || raw.organization_id || '',
    userId: raw.userId || raw.user_id || user?.id || '',
    fullName,
    email: user?.email,
    phone: user?.phone,
    staffRole,
    status: raw.status === 'inactive' ? 'inactive' : 'active',
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
  };
}

function normalizeApiClient(raw: RawBackendApiClient): OrganizationApiClient {
  const isRevoked = Boolean(
    raw.isRevoked || raw.is_revoked || raw.revokedAt || raw.revoked_at || raw.status === 'revoked'
  );
  const status = raw.status || (isRevoked ? 'revoked' : raw.suspendedAt ? 'suspended' : 'active');
  return {
    id: raw.id,
    organizationId: raw.organizationId || raw.organization_id || '',
    name: raw.name || 'System API Client',
    clientId: raw.clientId || raw.client_id || raw.id,
    status,
    isRevoked,
    revokedAt: raw.revokedAt || raw.revoked_at || null,
    suspendedAt: raw.suspendedAt || null,
    suspendedReason: raw.suspendedReason || null,
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
  };
}

function normalizeOrganization(raw: RawBackendOrganization): Organization {
  const typeCode: OrganizationType =
    raw.typeCode ||
    raw.type_code ||
    (raw.isIndividual || raw.is_individual ? 'clinic' : 'hospital');

  const membersRaw = raw.members || raw.organization_members || [];
  const members = membersRaw.map(normalizeMember);

  const apiClientsRaw = raw.apiClients || raw.api_clients || [];
  const apiClients = apiClientsRaw.map(normalizeApiClient);

  return {
    id: raw.id,
    name: raw.name,
    typeCode,
    status: raw.status || 'pending',
    officialEmail: raw.officialEmail || raw.official_email || raw.email || '',
    phone: raw.phone || '',
    address: raw.address || '',
    registrationNumber: raw.registrationNumber || raw.registration_number || '',
    isIndividual: Boolean(raw.isIndividual || raw.is_individual),
    createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.updated_at,
    rejectionReason: raw.rejectionReason || raw.rejection_reason,
    members,
    apiClients,
    membersCount: raw._count?.members ?? members.length,
    apiClientsCount: raw._count?.apiClients ?? raw._count?.api_clients ?? apiClients.length,
  };
}

export const organizationService = {
  async getOrganizations(
    params: OrganizationFilterParams = {}
  ): Promise<{ organizations: Organization[]; total: number; totalPages: number }> {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    // Backend ListOrganizationsQueryDto rejects unknown 'type' param; filter client-side if set
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const res = await apiClient<BackendOrganizationListResponse | RawBackendOrganization[]>(
      `/admin/organizations?${query.toString()}`
    );

    if (Array.isArray(res)) {
      const organizations = res.map(normalizeOrganization);
      return {
        organizations,
        total: organizations.length,
        totalPages:
          organizations.length === 0 ? 0 : Math.ceil(organizations.length / (params.limit ?? 20)),
      };
    }

    if (isRecord(res)) {
      const limit = params.limit ?? 20;
      if ('data' in res && res.data) {
        const envelopeData = res.data;
        if (Array.isArray(envelopeData)) {
          const organizations = envelopeData.map(normalizeOrganization);
          const total = organizations.length;
          return { organizations, total, totalPages: total === 0 ? 0 : Math.ceil(total / limit) };
        }
        if (
          isRecord(envelopeData) &&
          'items' in envelopeData &&
          Array.isArray(envelopeData.items)
        ) {
          const items = envelopeData.items as RawBackendOrganization[];
          const organizations = items.map(normalizeOrganization);
          const meta = envelopeData.meta as { total?: number; totalPages?: number } | undefined;
          const total = meta?.total ?? organizations.length;
          return {
            organizations,
            total,
            totalPages: meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / limit)),
          };
        }
      }

      const orgList = res as BackendOrganizationListResponse;
      if ('items' in orgList && Array.isArray(orgList.items)) {
        let organizations = orgList.items.map(normalizeOrganization);
        if (params.type && params.type !== 'all') {
          organizations = organizations.filter((o) => o.typeCode === params.type);
        }
        const total =
          params.type && params.type !== 'all'
            ? organizations.length
            : (orgList.meta?.total ?? organizations.length);
        return {
          organizations,
          total,
          totalPages:
            params.type && params.type !== 'all'
              ? total === 0
                ? 0
                : Math.ceil(total / limit)
              : (orgList.meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / limit))),
        };
      }

      if ('organizations' in orgList && Array.isArray(orgList.organizations)) {
        const organizations = orgList.organizations.map(normalizeOrganization);
        const total = orgList.total ?? organizations.length;
        return {
          organizations,
          total,
          totalPages: total === 0 ? 0 : Math.ceil(total / limit),
        };
      }
    }

    throw new Error('The service returned an unexpected response.');
  },

  async getOrganizationById(id: string): Promise<Organization | null> {
    const res = await apiClient<unknown>(`/admin/organizations/${id}`);
    if (!res) return null;

    const raw = unwrapData<RawBackendOrganization>(res, 'organization');
    if (!isRecord(raw) || !raw.id) {
      return null;
    }

    return normalizeOrganization(raw);
  },

  async updateOrganizationStatus(
    id: string,
    payload: UpdateOrganizationStatusPayload
  ): Promise<Organization> {
    const res = await apiClient<unknown>(`/admin/organizations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: payload.status,
        reason: payload.reason,
      }),
    });

    const unwrapped = unwrapData<RawBackendOrganization>(res, 'organization');
    let raw: RawBackendOrganization;

    if (isRecord(unwrapped) && unwrapped.id) {
      raw = unwrapped;
    } else {
      // Safe fallback ensuring id and target status are guaranteed
      raw = {
        id,
        name: isRecord(unwrapped) && typeof unwrapped.name === 'string' ? unwrapped.name : '',
        status: payload.status,
        updatedAt: new Date().toISOString(),
      };
    }

    if (!raw.status) {
      raw.status = payload.status;
    }

    return normalizeOrganization(raw);
  },

  async suspendApiClient(id: string, reason: string): Promise<void> {
    await apiClient(`/admin/api-clients/${id}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  },

  async restoreApiClient(id: string): Promise<void> {
    await apiClient(`/admin/api-clients/${id}/restore`, {
      method: 'PATCH',
    });
  },
};
