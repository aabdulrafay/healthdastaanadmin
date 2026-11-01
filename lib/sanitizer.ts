/**
 * Telemetry and Structured Log Sanitizer
 *
 * Automatically redacts PII, credentials, national identifiers (CNIC),
 * and bearer tokens before any diagnostic or client-side logging.
 */

const REDACTED_MARKER = '[REDACTED]';

const SENSITIVE_KEY_PATTERNS = [
  /pass(word)?/i,
  /secret/i,
  /token/i,
  /jwt/i,
  /auth(orization)?/i,
  /bearer/i,
  /cookie/i,
  /cnic/i,
  /national_id/i,
  /credit_?card/i,
  /api_?key/i,
];

/**
 * Masks a Pakistani CNIC (e.g. 42101-1234567-1 -> 42101-*******-1)
 */
export function maskCNIC(cnic: string): string {
  if (!cnic || typeof cnic !== 'string') return '';
  const digits = cnic.replace(/\D/g, '');
  if (digits.length === 13) {
    return `${digits.slice(0, 5)}-*******-${digits.slice(-1)}`;
  }
  return REDACTED_MARKER;
}

/**
 * Masks an E.164 phone number (e.g. +923001234567 -> +92300*****67)
 */
export function maskPhone(phone: string): string {
  if (!phone || typeof phone !== 'string') return '';
  const clean = phone.trim();
  if (clean.length > 7) {
    return `${clean.slice(0, 6)}*****${clean.slice(-2)}`;
  }
  return REDACTED_MARKER;
}

/**
 * Recursively scrubs objects, arrays, and strings to redact sensitive properties.
 */
export function sanitizeForLogging(data: unknown, depth = 0): unknown {
  if (depth > 5) return '[MAX_DEPTH_REACHED]';
  if (data === null || data === undefined) return data;

  if (typeof data === 'string') {
    // Check if looks like a JWT
    if (data.startsWith('ey') && data.includes('.') && data.length > 50) {
      return `${data.slice(0, 10)}...${REDACTED_MARKER}`;
    }
    // Check if looks like Bearer token
    if (data.toLowerCase().startsWith('bearer ')) {
      return `Bearer ${REDACTED_MARKER}`;
    }
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForLogging(item, depth + 1));
  }

  if (typeof data === 'object') {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      const isSensitiveKey = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));

      if (isSensitiveKey) {
        if (key.toLowerCase().includes('cnic') && typeof value === 'string') {
          sanitizedObj[key] = maskCNIC(value);
        } else {
          sanitizedObj[key] = REDACTED_MARKER;
        }
      } else {
        sanitizedObj[key] = sanitizeForLogging(value, depth + 1);
      }
    }
    return sanitizedObj;
  }

  return data;
}
