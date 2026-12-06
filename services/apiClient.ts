import { errorMessage } from '@/lib/errorMessage';
import { storage } from '@/lib/storage';
import { API_BASE_URL } from '@/lib/constants';

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function unwrapData<T = unknown>(response: unknown, primaryKey?: string): T {
  if (!isRecord(response)) {
    return response as T;
  }

  if (primaryKey && primaryKey in response && response[primaryKey] !== undefined) {
    return response[primaryKey] as T;
  }

  if ('data' in response && response.data !== undefined) {
    const data = response.data;
    if (isRecord(data) && primaryKey && primaryKey in data && data[primaryKey] !== undefined) {
      return data[primaryKey] as T;
    }
    return data as T;
  }

  return response as T;
}

let isRefreshing = false;
let refreshQueue: Array<(ok: boolean) => void> = [];
const inFlightGetRequests = new Map<string, Promise<unknown>>();

async function parseResponseBody(response: Response): Promise<unknown> {
  try {
    if (typeof response.json === 'function') {
      try {
        const cloned = typeof response.clone === 'function' ? response.clone() : response;
        return await cloned.json();
      } catch {
        // Fall back to text parsing
      }
    }

    if (typeof response.text === 'function') {
      const raw = await response.text();
      if (!raw || !raw.trim()) return null;
      try {
        return JSON.parse(raw);
      } catch {
        const contentType = response.headers?.get ? response.headers.get('content-type') || '' : '';
        if (contentType.includes('application/json')) return null;
        return raw;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function handleTokenRefresh(): Promise<boolean> {
  if (isRefreshing) {
    return new Promise((resolve) => {
      refreshQueue.push((ok) => resolve(ok));
    });
  }

  isRefreshing = true;

  try {
    const res = await fetch('/api/proxy/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error('Refresh failed');
    }

    refreshQueue.forEach((callback) => callback(true));
    refreshQueue = [];
    return true;
  } catch {
    storage.clearAll();
    refreshQueue.forEach((callback) => callback(false));
    refreshQueue = [];
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.replace('/login?expired=1');
    }
    return false;
  } finally {
    isRefreshing = false;
  }
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth = false, headers = {}, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const isGet = method === 'GET';

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${normalizedEndpoint}`;
  const cacheKey = isGet ? url : null;

  if (cacheKey && inFlightGetRequests.has(cacheKey)) {
    return inFlightGetRequests.get(cacheKey) as Promise<T>;
  }

  const executeRequest = async (): Promise<T> => {
    const requestHeaders = new Headers(headers);

    if (!requestHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
      requestHeaders.set('Content-Type', 'application/json');
    }

    const executeFetch = async (targetUrl: string): Promise<Response> => {
      return fetch(targetUrl, {
        ...rest,
        credentials: 'include',
        cache: 'no-store',
        headers: requestHeaders,
      });
    };

    try {
      let response = await executeFetch(url);

      if (response.status === 401 && !skipAuth) {
        const refreshed = await handleTokenRefresh();
        if (refreshed) {
          response = await executeFetch(url);
        }
      }

      const data = await parseResponseBody(response);

      if (!response.ok) {
        const fields = isRecord(data) ? data : {};
        const retryAfterSeconds =
          typeof fields.retryAfterSeconds === 'number'
            ? fields.retryAfterSeconds
            : Number(response.headers?.get('retry-after'));
        throw new ApiError(errorMessage(fields.errorCode), response.status, {
          errorCode: fields.errorCode,
          ...(Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
            ? { retryAfterSeconds }
            : {}),
        });
      }

      return (data ?? {}) as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Unable to connect to the service. Try again.', 0);
    }
  };

  const promise = executeRequest();

  if (cacheKey) {
    inFlightGetRequests.set(cacheKey, promise);
    promise
      .catch(() => {})
      .finally(() => {
        inFlightGetRequests.delete(cacheKey);
      });
  }

  return promise;
}
