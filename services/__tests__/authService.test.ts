import { describe, it, expect, beforeEach, vi } from 'vitest';
import { authService } from '../authService';
import { errorMessage } from '@/lib/errorMessage';
import { storage } from '@/lib/storage';
import * as apiClientModule from '../apiClient';

describe('authService', () => {
  beforeEach(() => {
    storage.clearAll();
    vi.restoreAllMocks();
  });

  it('starts an MFA challenge without storing an authenticated user', async () => {
    const api = vi
      .spyOn(apiClientModule, 'apiClient')
      .mockResolvedValueOnce({ mfaRequired: true, enrolled: true });
    await expect(
      authService.beginLogin({ email: ' ADMIN@example.test ', password: 'fixture-password' })
    ).resolves.toEqual({ mfaRequired: true, enrolled: true });
    expect(api).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({
        body: JSON.stringify({ identifier: 'admin@example.test', password: 'fixture-password' }),
        skipAuth: true,
      })
    );
    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getUser()).toBeNull();
  });

  it('rejects a response missing the MFA discriminator', async () => {
    vi.spyOn(apiClientModule, 'apiClient').mockResolvedValueOnce({ user: { role: 'super_admin' } });
    await expect(
      authService.beginLogin({ email: 'admin@example.test', password: 'fixture-password' })
    ).rejects.toThrow('Sign-in could not be completed.');
  });

  it.each([
    [401, 'INVALID_CREDENTIALS'],
    [403, 'WRONG_PORTAL'],
    [429, 'RATE_LIMITED'],
  ])('keeps sign-in failure %s safe and unauthenticated', async (status, errorCode) => {
    const privateMessage = 'Private fixture detail about an account lookup';
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        Response.json(
          { errorCode, message: privateMessage },
          { status, headers: status === 429 ? { 'Retry-After': '45' } : {} }
        )
      );
    await expect(
      authService.beginLogin({ email: 'admin@example.test', password: 'fixture-password' })
    ).rejects.toMatchObject({
      status,
      message: errorMessage(errorCode),
      data: { errorCode, ...(status === 429 ? { retryAfterSeconds: 45 } : {}) },
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(storage.getUser()).toBeNull();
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
