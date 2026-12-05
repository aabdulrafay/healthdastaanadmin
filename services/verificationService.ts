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
  category?: string;
  qualification?: string | null;
  bio?: string | null;
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verifiedAt?: string | null;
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

  return {
    id: prac.id,
    userId: prac.userId,
    fullName,
    email: prac.user?.email || '',
    phone: prac.user?.phone || '',
    pmdcNumber: prac.registrationNumber || 'Not provided',
    specialization: prac.category || 'Not provided',
    qualifications: prac.qualification
      ? prac.qualification
          .split(',')
          .map((q) => q.trim())
          .filter(Boolean)
      : [],
    medicalCouncilState: prac.registrationAuthority || 'Not provided',
    clinicHospitalName: '',
    clinicAddress: '',
    yearsOfExperience: 0,
    status,
    submittedAt: prac.createdAt || prac.user?.createdAt || '',
    reviewedAt: prac.verifiedAt || undefined,
    documents: Array.isArray(prac.credentials)
      ? prac.credentials.map((c) => mapCredential(c, prac.id))
      : [],
    notes: prac.bio || undefined,
  };
}

export const verificationService = {
  async getApplications(statusFilter?: string): Promise<PractitionerApplication[]> {
    const query = new URLSearchParams();
    query.set('limit', '100');
    if (
      statusFilter &&
      statusFilter !== 'all' &&
      ['pending', 'approved', 'rejected'].includes(statusFilter)
    ) {
      query.set('verificationStatus', statusFilter);
    }

    const res = await apiClient<BackendPractitionerListResponse>(
      `/admin/practitioners?${query.toString()}`
    );
    const items = Array.isArray(res?.items) ? res.items : [];
    return items.map(mapPractitionerToApplication);
  },

  async getApplicationById(id: string): Promise<PractitionerApplication | null> {
    try {
      const res = await apiClient<unknown>(`/admin/practitioners/${encodeURIComponent(id)}`);
      if (!res) return null;
      const raw = unwrapData<RawBackendPractitioner>(res);
      if (isRecord(raw) && raw.id) {
        return mapPractitionerToApplication(raw as RawBackendPractitioner);
      }
      return null;
    } catch {
      return null;
    }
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
