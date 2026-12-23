import { apiClient, unwrapData } from './apiClient';

export interface ProfileChangeRequestItem {
  id: string;
  userId: string;
  patientId?: string | null;
  practitionerId?: string | null;
  organizationId?: string | null;
  role: 'patient' | 'practitioner' | 'org_staff';
  field: string;
  oldValue?: string | null;
  newValue?: string | null;
  valueProvided: boolean;
  reason: string;
  supportingDocumentId?: string | null;
  supportingCredentialId?: string | null;
  createdAt: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export interface ProfileChangeDecisionResult {
  id: string;
  status: 'approved' | 'rejected';
  reviewedAt?: string;
  note?: string;
}

export interface PagedProfileChangeRequests {
  items: ProfileChangeRequestItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const changeRequestService = {
  async getPendingRequestsPaged(
    page = 1,
    limit = 20,
    background = false
  ): Promise<PagedProfileChangeRequests> {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    const res = await apiClient<unknown>(`/admin/profile-change-requests?${query.toString()}`, {
      method: 'GET',
      background,
    });
    const payload = res as {
      data?:
        | ProfileChangeRequestItem[]
        | {
            data?: ProfileChangeRequestItem[];
            meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
          };
      meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
    };
    const inner =
      payload?.data && !Array.isArray(payload.data) && 'data' in payload.data
        ? payload.data
        : payload;
    const rawList = Array.isArray(inner?.data)
      ? inner.data
      : unwrapData<ProfileChangeRequestItem[]>(res);
    const items = Array.isArray(rawList) ? rawList : [];
    const meta = (
      inner as { meta?: { page?: number; limit?: number; total?: number; totalPages?: number } }
    )?.meta;
    const total = meta?.total ?? items.length;
    const resolvedLimit = meta?.limit ?? limit;
    return {
      items,
      page: meta?.page ?? page,
      limit: resolvedLimit,
      total,
      totalPages: meta?.totalPages ?? (total === 0 ? 0 : Math.ceil(total / resolvedLimit)),
    };
  },

  async getPendingRequests(background = false): Promise<ProfileChangeRequestItem[]> {
    const paged = await this.getPendingRequestsPaged(1, 100, background);
    return paged.items;
  },

  async approveRequest(id: string, note: string): Promise<ProfileChangeDecisionResult> {
    const res = await apiClient<unknown>(
      `/admin/profile-change-requests/${encodeURIComponent(id)}/approve`,
      {
        method: 'PATCH',
        body: JSON.stringify({ note: note.trim() }),
      }
    );
    return unwrapData<ProfileChangeDecisionResult>(res);
  },

  async rejectRequest(id: string, note: string): Promise<ProfileChangeDecisionResult> {
    const res = await apiClient<unknown>(
      `/admin/profile-change-requests/${encodeURIComponent(id)}/reject`,
      {
        method: 'PATCH',
        body: JSON.stringify({ note: note.trim() }),
      }
    );
    return unwrapData<ProfileChangeDecisionResult>(res);
  },
};
