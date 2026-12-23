import { apiClient, unwrapData } from './apiClient';

export interface PractitionerCategoryRecord {
  code: string;
  display: string;
  active: boolean;
  canPrescribeMedicines: boolean;
  canOrderLabTests: boolean;
  canRecordDiagnoses: boolean;
  canWriteClinicalNotes: boolean;
}

export interface UpdateCapabilitiesPayload {
  canPrescribeMedicines?: boolean;
  canOrderLabTests?: boolean;
  canRecordDiagnoses?: boolean;
  canWriteClinicalNotes?: boolean;
  reason: string;
}

export const categoryService = {
  async getCategories(): Promise<PractitionerCategoryRecord[]> {
    const res = await apiClient<unknown>('/admin/reference/practitioner-categories');
    const list = unwrapData<PractitionerCategoryRecord[]>(res);
    return Array.isArray(list) ? list : [];
  },

  async updateCapabilities(
    code: string,
    payload: UpdateCapabilitiesPayload
  ): Promise<PractitionerCategoryRecord> {
    const res = await apiClient<unknown>(
      `/admin/reference/practitioner-categories/${encodeURIComponent(code)}/capabilities`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData<PractitionerCategoryRecord>(res);
  },

  async updateStatus(
    code: string,
    payload: { active: boolean; reason: string }
  ): Promise<PractitionerCategoryRecord> {
    const res = await apiClient<unknown>(
      `/admin/reference/practitioner-categories/${encodeURIComponent(code)}/active`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return unwrapData<PractitionerCategoryRecord>(res);
  },
};
