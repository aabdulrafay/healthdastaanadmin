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

export const changeRequestService = {
  async getPendingRequests(background = false): Promise<ProfileChangeRequestItem[]> {
    const res = await apiClient<unknown>('/admin/profile-change-requests', {
      method: 'GET',
      background,
    });
    const list = unwrapData<ProfileChangeRequestItem[]>(res);
    return Array.isArray(list) ? list : [];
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
