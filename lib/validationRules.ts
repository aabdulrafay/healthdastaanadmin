export const PERSON_NAME_MIN = 2;
export const PERSON_NAME_MAX = 100;

const PERSON_NAME_REGEX = /^[\p{L}\s.'-]+$/u;
const HAS_LETTER_REGEX = /\p{L}/u;
const HAS_DIGIT_REGEX = /[0-9\p{Nd}]/u;

export function normalizePersonName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function validatePersonName(value: string): string | null {
  const normalized = normalizePersonName(value);
  if (normalized.length < PERSON_NAME_MIN || normalized.length > PERSON_NAME_MAX) {
    return 'Enter a name using 2 to 100 letters.';
  }
  if (HAS_DIGIT_REGEX.test(normalized) || !PERSON_NAME_REGEX.test(normalized)) {
    return 'Enter a name using 2 to 100 letters.';
  }
  if (!HAS_LETTER_REGEX.test(normalized)) {
    return 'Enter a name using 2 to 100 letters.';
  }
  return null;
}

export function validateAdminPassword(value: string): string | null {
  const pwd = value.trim();
  if (
    pwd.length < 8 ||
    !/[a-z]/.test(pwd) ||
    !/[A-Z]/.test(pwd) ||
    !/\d/.test(pwd) ||
    !/[@$!%*?&]/.test(pwd)
  ) {
    return 'Use at least 8 characters with uppercase, lowercase, a number, and one of @$!%*?&.';
  }
  return null;
}

export function validateEmailAddress(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function normalizePakistanPhoneInput(value: string): string {
  const compact = value.replace(/[\s()-]/g, '');
  if (/^03[0-9]{9}$/.test(compact)) {
    return `+92${compact.slice(1)}`;
  }
  if (/^923[0-9]{9}$/.test(compact)) {
    return `+${compact}`;
  }
  return compact;
}

export function validateOptionalPakistanPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = normalizePakistanPhoneInput(trimmed);
  if (!/^\+923[0-9]{9}$/.test(normalized)) {
    return 'Enter a valid Pakistani mobile number (03XX-XXXXXXX or +923XXXXXXXXX).';
  }
  return null;
}
