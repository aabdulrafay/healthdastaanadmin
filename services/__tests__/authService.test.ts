import { describe, it, expect, beforeEach, vi } from 'vitest';
import { authService } from '../authService';
import { storage } from '@/lib/storage';
import * as apiClientModule from '../apiClient';

describe('authService', () => {
  beforeEach(() => {
    storage.clearAll();
    vi.restoreAllMocks();
  });

  it('authenticates Super Admin with valid credentials via API', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      accessToken: 'test_access_token_123',
      refreshToken: 'test_refresh_token_123',
      user: {
        id: 'adm_001',
        fullName: 'Super Administrator',
        email: 'admin@healthdastaan.com',
        roles: ['super_admin'],
        department: 'Operations',
      },
    });

    const res = await authService.login({
      email: 'admin@healthdastaan.com',
      password: 'validSecurePassword123!',
    });

    expect(res.user).toBeDefined();
    expect(res.user.role).toBe('super_admin');
    expect(res.tokens.accessToken).toBe('test_access_token_123');
    expect(storage.getAccessToken()).toBe('test_access_token_123');
    expect(storage.getUser()).toEqual(res.user);
  });

  it('rejects authentication with Access Denied for non-admin accounts', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      accessToken: 'patient_token_456',
      refreshToken: 'patient_refresh_456',
      user: {
        id: 'usr_pat_001',
        fullName: 'Standard Patient',
        email: 'patient@example.com',
        roles: ['patient'],
      },
    });

    await expect(
      authService.login({
        email: 'patient@example.com',
        password: 'patientPassword123!',
      })
    ).rejects.toThrow(/Access Denied/i);

    expect(storage.getAccessToken()).toBeNull();
  });

  it('handles rate limiting (HTTP 429) with non-leaking user-friendly message', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockRejectedValueOnce(
      new apiClientModule.ApiError('Too many requests', 429)
    );

    await expect(
      authService.login({
        email: 'admin@healthdastaan.com',
        password: 'password123',
      })
    ).rejects.toThrow(/Too many login attempts/i);
  });

  it('normalizes credential rejections into generic anti-enumeration error', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockRejectedValueOnce(
      new apiClientModule.ApiError('User not found with email non_existent@domain.com', 401)
    );

    await expect(
      authService.login({
        email: 'non_existent@domain.com',
        password: 'wrong_password',
      })
    ).rejects.toThrow('Invalid administrator email or password.');
  });

  it('clears storage and session tokens upon logout', async () => {
    storage.setAccessToken('active_session_token');
    storage.setUser({ id: 'adm_01', name: 'Admin', role: 'super_admin' });

    await authService.logout();

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getUser()).toBeNull();
  });

  it('fetches flat /auth/me user summary cleanly in getCurrentUser', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({
      id: 'adm_flat_1',
      email: 'master.admin@healthdastaan.com',
      fullName: 'Master Admin',
      roles: ['admin', 'super_admin'],
    });

    const user = await authService.getCurrentUser();
    expect(user).not.toBeNull();
    expect(user?.id).toBe('adm_flat_1');
    expect(user?.role).toBe('super_admin');
    expect(user?.email).toBe('master.admin@healthdastaan.com');
  });
});
