import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

const { mockGetFeatureFlags, mockToggleFeatureFlag } = vi.hoisted(() => ({
  mockGetFeatureFlags: vi.fn(),
  mockToggleFeatureFlag: vi.fn(),
}));

vi.mock('@/services/featureFlagService', () => ({
  featureFlagService: {
    getFeatureFlags: mockGetFeatureFlags,
    toggleFeatureFlag: mockToggleFeatureFlag,
  },
}));

vi.mock('@/components/layout/AdminLayout', () => ({
  AdminLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const toast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
};
vi.mock('@/hooks/useToast', () => ({ useToast: () => toast }));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'admin-1',
      email: 'admin@healthdastaan.com',
      givenName: 'Amina',
      familyName: 'Ali',
    },
  }),
}));

import FeatureFlagsPage from '@/app/feature-flags/page';

describe('FeatureFlagsPage safeguard and metadata rendering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders protected safeguard controls as disabled and avoids fabricated System Admin metadata', async () => {
    mockGetFeatureFlags.mockResolvedValue([
      {
        id: 'flag-1',
        key: 'consents.withdraw',
        name: 'Patient Consent Withdrawal',
        description: 'Allows patients to withdraw shared consent immediately.',
        category: 'compliance',
        isEnabled: true,
        isProtected: true,
        protectedReason: 'Mandatory patient privacy safeguard cannot be disabled.',
        affectedApis: ['/v1/consents/:id/withdraw'],
        disabledReason: null,
        lastToggledBy: null,
        lastToggledAt: null,
        criticality: 'critical',
      },
      {
        id: 'flag-2',
        key: 'auth.forgot_password',
        name: 'Password Recovery',
        description: 'Password recovery OTP delivery endpoint.',
        category: 'auth',
        isEnabled: false,
        isProtected: false,
        protectedReason: null,
        affectedApis: ['/v1/auth/forgot-password'],
        disabledReason: 'Mail maintenance',
        lastToggledBy: {
          id: 'adm-9',
          email: 'ops@healthdastaan.com',
          role: 'api_control_admin',
        },
        lastToggledAt: '2026-12-07T00:00:00.000Z',
        criticality: 'medium',
      },
    ]);

    render(<FeatureFlagsPage />);

    await waitFor(() => {
      expect(screen.getByText('Patient Consent Withdrawal')).toBeInTheDocument();
    });

    expect(screen.getByText('PROTECTED SAFEGUARD')).toBeInTheDocument();
    expect(
      screen.getByRole('switch', { name: 'Toggle Patient Consent Withdrawal' })
    ).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Toggle Password Recovery' })).not.toBeDisabled();
    expect(screen.queryByText(/System Admin/i)).not.toBeInTheDocument();
    expect(screen.getByText('ops@healthdastaan.com')).toBeInTheDocument();
  });
});
