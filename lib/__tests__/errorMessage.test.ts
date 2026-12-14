import { describe, it, expect } from 'vitest';
import { errorMessage, extractFieldErrors, formatErrorReference } from '../errorMessage';
import { normalizePersonName, validatePersonName } from '../validationRules';

describe('bilingual error mapper and validation rules', () => {
  it('maps CR-02 error codes in English and Urdu', () => {
    expect(errorMessage('SESSION_IDLE_TIMEOUT', 'en')).toContain('inactivity');
    expect(errorMessage('SESSION_IDLE_TIMEOUT', 'ur')).toContain('غیر فعالیت');
    expect(errorMessage('FEATURE_DISABLED', 'en')).toContain('temporarily disabled');
    expect(errorMessage('FEATURE_DISABLED', 'ur')).toContain('عارضی طور پر بند');
    expect(errorMessage('NETWORK_UNAVAILABLE', 'en')).toContain('Network');
    expect(errorMessage('REQUEST_TIMEOUT', 'en')).toContain('timed out');
    expect(errorMessage('SERVER_UNREACHABLE', 'en')).toContain('unreachable');
  });

  it('formats Error reference label in English and Urdu', () => {
    expect(formatErrorReference('req-abc-123', 'en')).toBe('Error reference: req-abc-123');
    expect(formatErrorReference('req-abc-123', 'ur')).toBe('خرابی کا حوالہ: req-abc-123');
    expect(formatErrorReference('', 'en')).toBeNull();
  });

  it('extracts field-level validation messages', () => {
    const mapped = extractFieldErrors(
      {
        errorCode: 'VALIDATION_FAILED',
        field: 'fullName',
        errors: [{ field: 'email', errorCode: 'EMAIL_INVALID' }],
      },
      'en'
    );
    expect(mapped.email).toBe('Enter a valid email address.');
    expect(mapped.fullName).toBe('Check your entries and try again.');
  });

  it('validates and normalizes personName according to backend rules', () => {
    expect(normalizePersonName('  Dr.  Ayesha   Khan  ')).toBe('Dr. Ayesha Khan');
    expect(validatePersonName('Ayesha Khan')).toBeNull();
    expect(validatePersonName('عائشہ خان')).toBeNull();
    expect(validatePersonName('A')).not.toBeNull();
    expect(validatePersonName('Admin 123')).not.toBeNull();
  });
});
