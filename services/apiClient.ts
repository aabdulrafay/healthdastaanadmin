import { errorMessage, resolveAdminLocale } from '@/lib/errorMessage';
import { storage } from '@/lib/storage';
import { API_BASE_URL } from '@/lib/constants';

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  background?: boolean;
  timeoutMs?: number;
}

export interface ApiFieldError {
  field: string;
  errorCode: string;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  errorCode?: string;
  requestId?: string;
  field?: string;
  feature?: string;
  missingFields?: string[];
  errors?: ApiFieldError[];
  retryAfterSeconds?: number;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    if (isRecord(data)) {
      if (typeof data.errorCode === 'string') this.errorCode = data.errorCode;
      if (typeof data.requestId === 'string') this.requestId = data.requestId;
      if (typeof data.field === 'string') this.field = data.field;
      if (typeof data.feature === 'string') this.feature = data.feature;
      if (Array.isArray(data.missingFields)) {
        this.missingFields = data.missingFields.filter((v): v is string => typeof v === 'string');
      }
      if (Array.isArray(data.errors)) {
        this.errors = data.errors
          .filter(
            (v): v is { field?: unknown; errorCode?: unknown } =>
              typeof v === 'object' && v !== null
          )
          .map((v) => ({
            field: typeof v.field === 'string' ? v.field : '',
            errorCode: typeof v.errorCode === 'string' ? v.errorCode : 'BAD_REQUEST',
          }))
          .filter((v) => v.field.length > 0);
      }
      if (typeof data.retryAfterSeconds === 'number') {
        this.retryAfterSeconds = data.retryAfterSeconds;
      }
    }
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
let sessionExpiredNotified = false;

export function resetAdminSessionLock(): void {
  sessionExpiredNotified = false;
}

export function isAdminSessionExpiredLocked(): boolean {
  return sessionExpiredNotified;
}

export function notifyAdminSessionExpired(reason = 'SESSION_IDLE_TIMEOUT'): void {
  sessionExpiredNotified = true;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('hd:admin-session-expired', {
        detail: { reason },
      })
    );
  }
}

function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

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

async function handleTokenRefresh(): Promise<{ ok: boolean; idleReason?: string }> {
  if (isRefreshing) {
    return new Promise((resolve) => {
      refreshQueue.push((ok) => resolve({ ok }));
    });
  }

  isRefreshing = true;

  try {
    const res = await fetch('/api/proxy/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-Background-Request': '1',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const body = (await parseResponseBody(res)) as Record<string, unknown> | null;
      const errCode = typeof body?.errorCode === 'string' ? body.errorCode : undefined;
      refreshQueue.forEach((callback) => callback(false));
      refreshQueue = [];
      storage.clearAll();
      const idleReason =
        errCode === 'SESSION_IDLE_TIMEOUT' || errCode === 'SESSION_EXPIRED' ? errCode : undefined;
      if (idleReason) {
        notifyAdminSessionExpired(idleReason);
      }
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.replace(idleReason ? '/login?reason=idle' : '/login?expired=1');
      }
      return { ok: false, idleReason };
    }

    refreshQueue.forEach((callback) => callback(true));
    refreshQueue = [];
    return { ok: true };
  } catch {
    storage.clearAll();
    refreshQueue.forEach((callback) => callback(false));
    refreshQueue = [];
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.replace('/login?expired=1');
    }
    return { ok: false };
  } finally {
    isRefreshing = false;
  }
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const {
    skipAuth = false,
    background = false,
    timeoutMs = 15_000,
    headers = {},
    ...rest
  } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const isGet = method === 'GET';

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${normalizedEndpoint}`;
  const cacheKey = isGet && !background ? url : null;

  if (cacheKey && inFlightGetRequests.has(cacheKey)) {
    return inFlightGetRequests.get(cacheKey) as Promise<T>;
  }

  const executeRequest = async (): Promise<T> => {
    const requestId = generateRequestId();
    const requestHeaders = new Headers(headers);

    if (!requestHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
      requestHeaders.set('Content-Type', 'application/json');
    }
    if (!requestHeaders.has('X-Request-Id')) {
      requestHeaders.set('X-Request-Id', requestId);
    }
    if (background && !requestHeaders.has('X-Background-Request')) {
      requestHeaders.set('X-Background-Request', '1');
    }

    const executeFetch = async (targetUrl: string): Promise<Response> => {
      const controller = new AbortController();
      let timedOut = false;
      const callerSignal = rest.signal;
      const onCallerAbort = () => controller.abort();
      if (callerSignal) {
        if (callerSignal.aborted) controller.abort();
        else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
      }
      const timerId =
        timeoutMs > 0
          ? setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, timeoutMs)
          : null;

      try {
        return await fetch(targetUrl, {
          ...rest,
          signal: controller.signal,
          credentials: 'include',
          cache: 'no-store',
          headers: requestHeaders,
        });
      } catch (err) {
        if (timedOut) {
          throw new ApiError(errorMessage('REQUEST_TIMEOUT', resolveAdminLocale()), 0, {
            errorCode: 'REQUEST_TIMEOUT',
            requestId,
          });
        }
        throw err;
      } finally {
        if (timerId !== null) clearTimeout(timerId);
        if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
      }
    };

    try {
      let response = await executeFetch(url);
      let data = await parseResponseBody(response);

      if (response.status === 401 && !skipAuth) {
        const fields = isRecord(data) ? data : {};
        const code = typeof fields.errorCode === 'string' ? fields.errorCode : undefined;
        if (code === 'SESSION_IDLE_TIMEOUT' || code === 'SESSION_EXPIRED') {
          const responseReqId =
            (typeof fields.requestId === 'string' && fields.requestId) ||
            response.headers?.get?.('x-request-id') ||
            requestId;
          storage.clearAll();
          notifyAdminSessionExpired(code);
          throw new ApiError(errorMessage(code, resolveAdminLocale()), 401, {
            ...fields,
            errorCode: code,
            requestId: responseReqId,
          });
        }

        const refreshed = await handleTokenRefresh();
        if (refreshed.ok) {
          response = await executeFetch(url);
          data = await parseResponseBody(response);
        } else if (refreshed.idleReason) {
          throw new ApiError(errorMessage(refreshed.idleReason, resolveAdminLocale()), 401, {
            errorCode: refreshed.idleReason,
            requestId,
          });
        }
      }

      if (!response.ok) {
        const fields = isRecord(data) ? data : {};
        const responseReqId =
          (typeof fields.requestId === 'string' && fields.requestId) ||
          response.headers?.get?.('x-request-id') ||
          requestId;
        const retryAfterSeconds =
          typeof fields.retryAfterSeconds === 'number'
            ? fields.retryAfterSeconds
            : Number(response.headers?.get?.('retry-after'));
        const errCode = typeof fields.errorCode === 'string' ? fields.errorCode : undefined;

        if (
          response.status === 401 &&
          !skipAuth &&
          (errCode === 'SESSION_IDLE_TIMEOUT' || errCode === 'SESSION_EXPIRED')
        ) {
          storage.clearAll();
          notifyAdminSessionExpired(errCode);
        }

        throw new ApiError(errorMessage(errCode, resolveAdminLocale()), response.status, {
          ...fields,
          errorCode: errCode,
          requestId: responseReqId,
          ...(Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
            ? { retryAfterSeconds }
            : {}),
        });
      }

      return (data ?? {}) as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const transportCode = offline ? 'NETWORK_UNAVAILABLE' : 'SERVER_UNREACHABLE';
      throw new ApiError(errorMessage(transportCode, resolveAdminLocale()), 0, {
        errorCode: transportCode,
        requestId,
      });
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
