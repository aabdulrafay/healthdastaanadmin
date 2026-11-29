import {
  PractitionerApplication,
  ApplicationStatus,
  CredentialDocument,
} from '@/types/verification';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawBackendCredential {
  id: string;
  docType?: string;
  fileKey?: string;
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
  verified?: boolean;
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

function mapCredential(c: RawBackendCredential): CredentialDocument {
  const statusMap: Record<string, CredentialDocument['status']> = {
    approved: 'valid',
    rejected: 'suspicious',
    pending: 'pending_review',
  };
  return {
    id: c.id,
    name: c.fileName || c.docType || 'Credential Document',
    type: (c.docType as CredentialDocument['type']) || 'pmdc_license',
    fileUrl: c.fileKey || '',
    fileSizeBytes: c.sizeBytes || 0,
    uploadedAt: c.createdAt || new Date().toISOString(),
    status: statusMap[c.status || 'pending'] || 'pending_review',
  };
}

function mapPractitionerToApplication(prac: RawBackendPractitioner): PractitionerApplication {
  const isApproved = prac.verified === true && prac.verificationStatus === 'approved';
  const status: ApplicationStatus = isApproved
    ? 'approved'
    : prac.verificationStatus === 'rejected'
      ? 'rejected'
      : 'pending';

  const fullName =
    [prac.givenName, prac.familyName].filter(Boolean).join(' ').trim() ||
    prac.user?.email ||
    'Practitioner Applicant';

  return {
    id: prac.id,
    userId: prac.userId,
    fullName,
    email: prac.user?.email || '',
    phone: prac.user?.phone || '',
    pmdcNumber: prac.registrationNumber || 'PENDING',
    specialization: prac.category || 'general_physician',
    qualifications: prac.qualification
      ? prac.qualification
          .split(',')
          .map((q) => q.trim())
          .filter(Boolean)
      : [],
    medicalCouncilState: prac.registrationAuthority || 'Pakistan Medical & Dental Council (PMDC)',
    clinicHospitalName: '',
    clinicAddress: '',
    yearsOfExperience: 0,
    status,
    submittedAt: prac.createdAt || prac.user?.createdAt || new Date().toISOString(),
    reviewedAt: prac.verifiedAt || undefined,
    documents: Array.isArray(prac.credentials) ? prac.credentials.map(mapCredential) : [],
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
    await apiClient(`/admin/practitioners/${encodeURIComponent(id)}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'approved',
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
    await apiClient(`/admin/practitioners/${encodeURIComponent(id)}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'rejected',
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
