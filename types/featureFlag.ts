export type FlagCategory = 'telehealth' | 'onboarding' | 'auth' | 'infrastructure' | 'compliance';

export interface FeatureFlagActor {
  id: string;
  name?: string | null;
  email: string | null;
  role: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string;
  category: FlagCategory | null;
  isEnabled: boolean;
  isProtected: boolean;
  protectedReason?: string | null;
  affectedApis: string[];
  disabledReason?: string | null;
  lastToggledBy: FeatureFlagActor | null;
  lastToggledAt: string | null;
  criticality: 'low' | 'medium' | 'high' | 'critical' | null;
}

export interface ToggleFlagPayload {
  flagKey: string;
  isEnabled: boolean;
  reason: string;
}
