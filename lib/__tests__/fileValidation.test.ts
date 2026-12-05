import { describe, expect, it } from 'vitest';
import { sanitizeFileName, validateClinicalFile, validateMagicBytes } from '../fileValidation';

describe('fileValidation utility', () => {
  it('sanitizes filenames stripping traversal paths and dangerous extensions', () => {
    expect(sanitizeFileName('../../secret.pdf')).toBe('secret.pdf');
    expect(sanitizeFileName('malicious.php.jpg')).toBe('malicious.jpg');
    expect(sanitizeFileName('test\x00file.png')).toBe('testfile.png');
  });

  it('validates a legitimate PDF document', () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]); // %PDF-1
    const result = validateClinicalFile({
      name: 'pmdc_certificate.pdf',
      size: 1024 * 100, // 100 KB
      type: 'application/pdf',
      bytes: pdfBytes,
    });

    expect(result.valid).toBe(true);
    expect(result.sanitizedFileName).toBe('pmdc_certificate.pdf');
  });

  it('validates a legitimate JPEG image', () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const result = validateClinicalFile({
      name: 'clinic_license.jpg',
      size: 1024 * 200,
      type: 'image/jpeg',
      bytes: jpegBytes,
    });

    expect(result.valid).toBe(true);
  });

  it('rejects SVG files to prevent stored XSS', () => {
    const result = validateClinicalFile({
      name: 'logo.svg',
      size: 500,
      type: 'image/svg+xml',
    });

    expect(result.valid).toBe(false);
    expect(result.error).toContain('SVG format is strictly prohibited');
  });

  it('rejects oversized files exceeding 5MB', () => {
    const result = validateClinicalFile({
      name: 'huge_scan.pdf',
      size: 10 * 1024 * 1024, // 10 MB
      type: 'application/pdf',
    });

    expect(result.valid).toBe(false);
    expect(result.error).toContain('exceeds maximum allowed size');
  });

  it('rejects files with invalid magic byte signature', () => {
    const fakeBytes = new Uint8Array([0x47, 0x49, 0x46, 0x38]); // GIF8
    const check = validateMagicBytes(fakeBytes);
    expect(check.valid).toBe(false);
  });
});
