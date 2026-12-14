import enMessages from '@/messages/en.json';
import urMessages from '@/messages/ur.json';

export type SupportedLocale = 'en' | 'ur';

export function resolveAdminLocale(explicit?: string): SupportedLocale {
  if (explicit === 'ur' || explicit === 'en') return explicit;
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang?.toLowerCase();
    if (lang.startsWith('ur')) return 'ur';
  }
  return 'en';
}

export function errorMessage(code: unknown, locale?: string): string {
  const resolvedLocale = resolveAdminLocale(locale);
  const dict: Record<string, string> =
    resolvedLocale === 'ur' ? urMessages.apiErrors : enMessages.apiErrors;
  return typeof code === 'string' && Object.hasOwn(dict, code) ? dict[code] : dict.fallback;
}

export function formatErrorReference(requestId?: string | null, locale?: string): string | null {
  if (!requestId || !requestId.trim()) return null;
  const resolvedLocale = resolveAdminLocale(locale);
  const template = resolvedLocale === 'ur' ? urMessages.errorReference : enMessages.errorReference;
  return template.replace('{requestId}', requestId.trim());
}

export interface ApiErrorLike {
  message?: string;
  errorCode?: unknown;
  requestId?: string;
  field?: string;
  errors?: Array<{ field?: unknown; errorCode?: unknown }>;
  data?: unknown;
}

function readErrorPayload(error: unknown): {
  errorCode?: unknown;
  requestId?: string;
  field?: string;
  errors?: Array<{ field?: unknown; errorCode?: unknown }>;
} {
  if (!error || typeof error !== 'object') return {};
  const obj = error as ApiErrorLike;
  const nested =
    obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : {};
  return {
    errorCode: obj.errorCode ?? nested.errorCode,
    requestId:
      typeof obj.requestId === 'string'
        ? obj.requestId
        : typeof nested.requestId === 'string'
          ? nested.requestId
          : undefined,
    field:
      typeof obj.field === 'string'
        ? obj.field
        : typeof nested.field === 'string'
          ? nested.field
          : undefined,
    errors: Array.isArray(obj.errors)
      ? obj.errors
      : Array.isArray(nested.errors)
        ? (nested.errors as Array<{ field?: unknown; errorCode?: unknown }>)
        : undefined,
  };
}

export function extractFieldErrors(error: unknown, locale?: string): Record<string, string> {
  const payload = readErrorPayload(error);
  const mapped: Record<string, string> = {};
  if (Array.isArray(payload.errors)) {
    for (const item of payload.errors) {
      if (item && typeof item.field === 'string' && item.field.trim()) {
        mapped[item.field.trim()] = errorMessage(item.errorCode, locale);
      }
    }
  }
  if (payload.field && !mapped[payload.field]) {
    mapped[payload.field] = errorMessage(payload.errorCode, locale);
  }
  return mapped;
}

export function getErrorReferenceLabel(error: unknown, locale?: string): string | null {
  const payload = readErrorPayload(error);
  return formatErrorReference(payload.requestId, locale);
}

export function getUserFacingErrorMessage(
  error: unknown,
  fallback?: string,
  locale?: string
): string {
  const payload = readErrorPayload(error);
  if (typeof payload.errorCode === 'string') {
    return errorMessage(payload.errorCode, locale);
  }
  if (fallback) return fallback;
  return errorMessage(null, locale);
}
