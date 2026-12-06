import { describe, expect, it } from 'vitest';
import { maskCNIC, maskPhone, sanitizeForLogging } from '../sanitizer';

describe('sanitizer utility', () => {
  it('masks CNIC numbers retaining only area and verification digits', () => {
    expect(maskCNIC('42101-1234567-1')).toBe('XXXXX-XXXXXXX-1');
    expect(maskCNIC('3520298765432')).toBe('XXXXX-XXXXXXX-2');
  });

  it('masks phone numbers', () => {
    expect(maskPhone('+923001234567')).toBe('+92 3XX XXXXX67');
  });

  it('redacts sensitive fields in nested payloads', () => {
    const rawPayload = {
      user: 'admin.synthetic@healthdastaan.local',
      password: 'Synthetic@TestPassword123!',
      accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.doNotLeakThis',
      refreshToken: 'refresh_token_value_abc',
      patient: {
        name: 'Ahmed Khan',
        cnic: '42101-1234567-1',
      },
    };

    const sanitized = sanitizeForLogging(rawPayload) as typeof rawPayload;

    expect(sanitized.user).toBe('admin.synthetic@healthdastaan.local');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.accessToken).toBe('[REDACTED]');
    expect(sanitized.refreshToken).toBe('[REDACTED]');
    expect(sanitized.patient.name).toBe('Ahmed Khan');
    expect(sanitized.patient.cnic).toBe('XXXXX-XXXXXXX-1');
  });
});
