import {
  PractitionerApplication,
  ApplicationStatus,
  CredentialDocument,
} from '@/types/verification';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawBackendCredential {
  id: string;
  docType?: string;
  downloadUrl?: string;
  fileName?: string;
  contentType?: string;
  sizeBytes?: number;
  status?: string;
  createdAt?: string;
}

interface RawBackendPractitioner {
  id: string;
  userId: string;
  givenName?: string;
  familyName?: string;
  registrationNumber?: string;
  registrationAuthority?: string | null;
  requiresRegistrationNumber?: boolean;
  category?: string;
  categoryReferenceCode?: string | null;
  categoryReference?: {
    code: string;
    display?: string;
    requiresRegistrationNumber?: boolean;
  } | null;
  qualification?: string | null;
  qualifications?: Array<{
    qualificationCode?: string;
    qualificationYear?: number | null;
    qualification?: { code?: string; display?: string | null } | null;
  }>;
  specializations?: Array<{
    specializationCode?: string;
    specialization?: { code?: string; display?: string | null } | null;
  }>;
  bio?: string | null;
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verifiedAt?: string | null;
  verifiedByUserId?: string | null;
  verifiedByUser?: {
    id?: string;
    email?: string | null;
    fullName?: string | null;
    adminProfile?: { fullName?: string | null } | null;
  } | null;
  pmdcRegisterCheckedByUserId?: string | null;
  pmdcRegisterCheckedAt?: string | null;
  createdAt?: string;
  user?: {
    id: string;
    email?: string | null;
    phone?: string | null;
    status?: string;
    createdAt?: string;
  } | null;
  credentials?: RawBackendCredential[];
}

interface BackendPractitionerListResponse {
  items?: RawBackendPractitioner[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function toProxyCredentialUrl(practitionerId: string, c: RawBackendCredential): string {
  if (c.downloadUrl && c.downloadUrl.startsWith('/')) {
    const subPath = c.downloadUrl.startsWith('/v1/') ? c.downloadUrl.slice(3) : c.downloadUrl;
    return `/api/proxy${subPath}`;
  }
  return `/api/proxy/admin/practitioners/${encodeURIComponent(practitionerId)}/credentials/${encodeURIComponent(c.id)}`;
}

function mapCredential(c: RawBackendCredential, practitionerId: string): CredentialDocument {
  const statusMap: Record<string, CredentialDocument['status']> = {
    approved: 'valid',
    rejected: 'suspicious',
    pending: 'pending_review',
  };
  return {
    id: c.id,
    name: c.fileName || c.docType || 'Credential Document',
    type: (c.docType as CredentialDocument['type']) || 'pmdc_license',
    fileUrl: toProxyCredentialUrl(practitionerId, c),
    fileSizeBytes: c.sizeBytes || 0,
    uploadedAt: c.createdAt || '',
    status: statusMap[c.status || 'pending'] || 'pending_review',
  };
}

function mapPractitionerToApplication(prac: RawBackendPractitioner): PractitionerApplication {
  const status: ApplicationStatus =
    prac.verificationStatus === 'approved'
      ? 'approved'
      : prac.verificationStatus === 'rejected'
        ? 'rejected'
        : 'pending';

  const fullName =
    [prac.givenName, prac.familyName].filter(Boolean).join(' ').trim() ||
    prac.user?.email ||
    'Not provided';

  const structuredQualifications = Array.isArray(prac.qualifications)
    ? prac.qualifications
        .map((q) => {
          const label =
            q.qualification?.display || q.qualification?.code || q.qualificationCode || '';
          if (!label) return '';
          return q.qualificationYear ? `${label} (${q.qualificationYear})` : label;
        })
        .filter(Boolean)
    : [];

  const textQualifications = prac.qualification
    ? prac.qualification
        .split(',')
        .map((q) => q.trim())
        .filter(Boolean)
    : [];

  const qualifications =
    structuredQualifications.length > 0 ? structuredQualifications : textQualifications;

  const specializations = Array.isArray(prac.specializations)
    ? prac.specializations
        .map(
          (s) => s.specialization?.display || s.specialization?.code || s.specializationCode || ''
        )
        .filter(Boolean)
    : [];

  const reviewedByAdminName =
    prac.verifiedByUser?.adminProfile?.fullName ||
    prac.verifiedByUser?.fullName ||
    (prac.verifiedByUser || prac.verifiedByUserId ? 'Name not set' : undefined);

  const requiresRegistrationNumber =
    prac.requiresRegistrationNumber ??
    prac.categoryReference?.requiresRegistrationNumber ??
    prac.registrationAuthority?.toUpperCase() !== 'NONE';

  return {
    id: prac.id,
    userId: prac.userId,
    fullName,
    email: prac.user?.email || '',
    phone: prac.user?.phone || '',
    pmdcNumber: requiresRegistrationNumber
      ? prac.registrationNumber || 'Not provided'
      : prac.registrationAuthority?.toUpperCase() === 'NONE'
        ? 'Not required'
        : prac.registrationNumber || 'Not provided',
    requiresRegistrationNumber,
    category:
      prac.categoryReference?.display ||
      prac.category ||
      prac.categoryReferenceCode ||
      'Not provided',
    specialization:
      specializations[0] || prac.categoryReference?.display || prac.category || 'Not provided',
    specializations,
    qualifications,
    medicalCouncilState: prac.registrationAuthority || 'Not provided',
    clinicHospitalName: '',
    clinicAddress: '',
    yearsOfExperience: 0,
    status,
    submittedAt: prac.createdAt || prac.user?.createdAt || '',
    reviewedAt: prac.verifiedAt || undefined,
    reviewedByAdminId: prac.verifiedByUserId || undefined,
    reviewedByAdminName,
    pmdcRegisterCheckedAt: prac.pmdcRegisterCheckedAt || undefined,
    pmdcRegisterCheckedByUserId: prac.pmdcRegisterCheckedByUserId || undefined,
    documents: Array.isArray(prac.credentials)
      ? prac.credentials.map((c) => mapCredential(c, prac.id))
      : [],
    notes: prac.bio || undefined,
  };
}

export interface PagedPractitionerApplications {
  items: PractitionerApplication[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const verificationService = {
  async getApplicationsPaged(
    page = 1,
    limit = 20,
    statusFilter?: string
  ): Promise<PagedPractitionerApplications> {
    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('limit', String(limit));
    if (
      statusFilter &&
      statusFilter !== 'all' &&
      ['pending', 'approved', 'rejected'].includes(statusFilter)
    ) {
      query.set('verificationStatus', statusFilter);
    }

    const res = await apiClient<
      BackendPractitionerListResponse & {
        data?: RawBackendPractitioner[];
        meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
      }
    >(`/admin/practitioners?${query.toString()}`);
    const rawItems = Array.isArray(res?.items)
      ? res.items
      : Array.isArray(res?.data)
        ? res.data
        : null;
    if (!rawItems) throw new Error('The service returned an unexpected response.');
    const items = rawItems.map(mapPractitionerToApplication);
    const total = res.meta?.total ?? items.length;
    const resolvedLimit = res.meta?.limit ?? limit;
    return {
      items,
      page: res.meta?.page ?? page,
      limit: resolvedLimit,
      total,
      totalPages: res.meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / resolvedLimit)),
    };
  },

  async getApplications(statusFilter?: string): Promise<PractitionerApplication[]> {
    const paged = await this.getApplicationsPaged(1, 100, statusFilter);
    return paged.items;
  },

  async getApplicationById(id: string): Promise<PractitionerApplication | null> {
    const res = await apiClient<unknown>(`/admin/practitioners/${encodeURIComponent(id)}`);
    if (!res) return null;
    const raw = unwrapData<RawBackendPractitioner>(res);
    if (isRecord(raw) && raw.id) {
      return mapPractitionerToApplication(raw as RawBackendPractitioner);
    }
    return null;
  },

  async recordPmdcRegisterCheck(
    id: string,
    reason = 'Manually verified registration details on the public PMDC register.'
  ): Promise<void> {
    await apiClient(`/admin/practitioners/${encodeURIComponent(id)}/pmdc-register-check`, {
      method: 'POST',
      body: JSON.stringify({
        checked: true,
        reason: reason.trim(),
      }),
    });
  },

  async approveApplication(
    id: string,
    adminName: string,
    notes?: string
  ): Promise<PractitionerApplication> {
    await apiClient(`/admin/practitioners/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify({
        reason: notes || `Verified against licensing registry by ${adminName}`,
      }),
    });

    const refreshed = await this.getApplicationById(id);
    if (!refreshed) {
      throw new Error(
        'Practitioner approved on backend, but refreshed details could not be loaded.'
      );
    }
    return refreshed;
  },

  async rejectApplication(
    id: string,
    reason: string,
    category:
      'invalid_pmdc' | 'expired_credentials' | 'name_mismatch' | 'forged_document' | 'other',
    _adminName: string
  ): Promise<PractitionerApplication> {
    await apiClient(`/admin/practitioners/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: JSON.stringify({
        reason: `[${category.toUpperCase()}] ${reason}`,
      }),
    });

    const refreshed = await this.getApplicationById(id);
    if (!refreshed) {
      throw new Error(
        'Practitioner rejected on backend, but refreshed details could not be loaded.'
      );
    }
    return {
      ...refreshed,
      rejectionReason: reason,
      rejectionCategory: category,
    };
  },
};
