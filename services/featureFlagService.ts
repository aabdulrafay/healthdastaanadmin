import { FeatureFlag, FlagCategory, ToggleFlagPayload } from '@/types/featureFlag';
import { apiClient, unwrapData, isRecord } from './apiClient';

interface RawBackendFeatureFlag {
  id?: string;
  key: string;
  name?: string;
  description?: string;
  isEnabled: boolean;
  isProtected?: boolean;
  protectedReason?: string | null;
  disabledReason?: string | null;
  disabledAt?: string | null;
  updatedAt?: string | null;
  category?: FlagCategory;
  affectedApis?: string[];
  lastToggledAt?: string | null;
  lastToggledBy?: {
    id: string;
    name?: string | null;
    email: string | null;
    role: string;
  } | null;
  disabledByUser?: {
    id: string;
    email: string | null;
    role: string;
  } | null;
  criticality?: 'low' | 'medium' | 'high' | 'critical';
}

const VALID_CATEGORIES = new Set<FlagCategory>([
  'telehealth',
  'onboarding',
  'auth',
  'infrastructure',
  'compliance',
]);

function normalizeFeatureFlag(raw: RawBackendFeatureFlag): FeatureFlag {
  const category: FlagCategory | null =
    raw.category && VALID_CATEGORIES.has(raw.category) ? raw.category : null;

  const actorSource = raw.lastToggledBy ?? raw.disabledByUser ?? null;
  const lastToggledBy = actorSource
    ? {
        id: actorSource.id,
        name:
          'name' in actorSource && typeof actorSource.name === 'string'
            ? actorSource.name
            : actorSource.email,
        email: actorSource.email,
        role: actorSource.role,
      }
    : null;

  return {
    id: raw.id || raw.key,
    key: raw.key,
    name: raw.name || raw.key,
    description: raw.description || '',
    category,
    isEnabled: Boolean(raw.isEnabled),
    isProtected: Boolean(raw.isProtected),
    protectedReason: raw.protectedReason ?? null,
    affectedApis: Array.isArray(raw.affectedApis) ? raw.affectedApis : [],
    disabledReason: raw.disabledReason ?? null,
    lastToggledAt: raw.lastToggledAt ?? raw.disabledAt ?? null,
    lastToggledBy,
    criticality: raw.criticality ?? null,
  };
}

export const featureFlagService = {
  async getFeatureFlags(): Promise<FeatureFlag[]> {
    const res = await apiClient<
      RawBackendFeatureFlag[] | { flags?: RawBackendFeatureFlag[]; items?: RawBackendFeatureFlag[] }
    >('/admin/feature-flags');

    if (Array.isArray(res)) {
      return res.map(normalizeFeatureFlag);
    }
    if (res && Array.isArray(res.flags)) {
      return res.flags.map(normalizeFeatureFlag);
    }
    if (res && Array.isArray(res.items)) {
      return res.items.map(normalizeFeatureFlag);
    }
    throw new Error('The service returned an unexpected response.');
  },

  async toggleFeatureFlag(payload: ToggleFlagPayload): Promise<FeatureFlag> {
    const res = await apiClient<unknown>(
      `/admin/feature-flags/${encodeURIComponent(payload.flagKey)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          isEnabled: payload.isEnabled,
          reason: payload.reason || undefined,
        }),
      }
    );

    const raw = unwrapData<RawBackendFeatureFlag>(res, 'flag');
    if (isRecord(raw) && raw.key === payload.flagKey && typeof raw.isEnabled === 'boolean') {
      return normalizeFeatureFlag(raw);
    }
    throw new Error('The service returned an unexpected response.');
  },

  async getFeeSchedule(): Promise<{
    dayStartHour: number;
    nightStartHour: number;
    timezone: string;
  }> {
    const res = await apiClient<unknown>('/admin/settings');
    const list = Array.isArray(res) ? res : [];
    const feeItem = list.find((item) => isRecord(item) && item.key === 'fee_schedule') as
      Record<string, unknown> | undefined;
    const val = (feeItem?.valueJson as Record<string, unknown> | undefined) ?? {};
    return {
      dayStartHour: typeof val.dayStartHour === 'number' ? val.dayStartHour : 8,
      nightStartHour: typeof val.nightStartHour === 'number' ? val.nightStartHour : 20,
      timezone: typeof val.timezone === 'string' ? val.timezone : 'Asia/Karachi',
    };
  },

  async updateFeeSchedule(
    dayStartHour: number,
    nightStartHour: number,
    reason: string
  ): Promise<{ dayStartHour: number; nightStartHour: number; timezone: string }> {
    const res = await apiClient<Record<string, unknown>>('/admin/settings/fee_schedule', {
      method: 'PATCH',
      body: JSON.stringify({
        valueJson: { dayStartHour, nightStartHour, timezone: 'Asia/Karachi' },
        reason,
      }),
    });
    const val = (res?.valueJson as Record<string, unknown> | undefined) ?? {};
    return {
      dayStartHour: typeof val.dayStartHour === 'number' ? val.dayStartHour : dayStartHour,
      nightStartHour: typeof val.nightStartHour === 'number' ? val.nightStartHour : nightStartHour,
      timezone: typeof val.timezone === 'string' ? val.timezone : 'Asia/Karachi',
    };
  },
};
