import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { apiClient, ApiError } from '../apiClient';
import { errorMessage } from '@/lib/errorMessage';
import { storage } from '@/lib/storage';

describe('apiClient', () => {
  beforeEach(() => {
    storage.clearAll();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes network errors into ApiError instances', async () => {
    vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Network connection failed'));

    await expect(apiClient('/admin/users')).rejects.toThrow(ApiError);
    await expect(apiClient('/admin/users')).rejects.toThrow(errorMessage('SERVER_UNREACHABLE'));
  });

  it('sends X-Background-Request: 1 when background option is true and emits idle event on 401 SESSION_IDLE_TIMEOUT', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ remainingSeconds: 300 }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'x-request-id': 'req-idle-9' }),
        json: async () => ({ errorCode: 'SESSION_IDLE_TIMEOUT', requestId: 'req-idle-9' }),
      } as unknown as Response);

    const listener = vi.fn();
    window.addEventListener('hd:admin-session-expired', listener);

    await apiClient('/auth/session', { background: true });
    const reqInit = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((reqInit.headers as Headers).get('X-Background-Request')).toBe('1');

    await expect(apiClient('/admin/admins')).rejects.toThrow(errorMessage('SESSION_IDLE_TIMEOUT'));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    window.removeEventListener('hd:admin-session-expired', listener);
  });

  it('normalizes HTTP 400/500 responses with status and a catalogued message', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      json: async () => ({ errorCode: 'FORBIDDEN', message: 'Insufficient clinical permission' }),
    } as unknown as Response);

    try {
      await apiClient('/admin/users');
      expect.fail('Should have thrown an ApiError');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(403);
      expect(apiErr.message).toBe(errorMessage('FORBIDDEN'));
    }
  });

  it('uses BFF credentials: include and never attaches Bearer token from browser JS', async () => {
    storage.setAccessToken('should_not_be_stored');

    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    } as unknown as Response);

    await apiClient('/admin/users');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const opts = fetchSpy.mock.calls[0][1] as RequestInit;
    const headers = opts.headers as Headers;
    expect(opts.credentials).toBe('include');
    expect(headers.get('Authorization')).toBeNull();
    expect(storage.getAccessToken()).toBeNull();
  });

  it('handles 401 by calling BFF /api/proxy/auth/refresh and replaying request', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ message: 'Token expired' }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: 'replayed_success' }),
      } as unknown as Response);

    const result = await apiClient<{ data: string }>('/admin/users');

    expect(result.data).toBe('replayed_success');
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy.mock.calls[1][0]).toBe('/api/proxy/auth/refresh');
  });
});
