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
    await expect(apiClient('/admin/users')).rejects.toThrow(
      'Unable to connect to the service. Try again.'
    );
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
