/**
 * Clinical File Upload Security & Validation Module
 *
 * Implements strict defense-in-depth validation for documents, licenses,
 * medical reports, and identity verification images.
 */

export interface FileValidationOptions {
  maxSizeInBytes?: number;
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedFileName?: string;
}

export const DEFAULT_MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_CLINICAL_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];

export const ALLOWED_CLINICAL_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];

export const DANGEROUS_EXTENSIONS = [
  '.svg',
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.php',
  '.js',
  '.html',
  '.htm',
  '.jsp',
  '.asp',
  '.aspx',
  '.py',
  '.pl',
  '.cgi',
  '.vbs',
  '.scr',
];

/**
 * Sanitizes a filename to prevent path traversal, double extensions, and special characters.
 */
export function sanitizeFileName(rawName: string): string {
  if (!rawName) return 'unnamed_file';

  // 1. Strip directory traversal sequences and slashes
  let clean = rawName.replace(/^.*[\\/]/, '');

  // 2. Remove null bytes and non-printable control characters
  clean = clean.replace(/[\x00-\x1F\x7F]/g, '');

  // 3. Remove leading/trailing spaces and dots
  clean = clean.trim().replace(/^\.+/, '');

  // 4. Ensure no multiple dangerous extensions exist (e.g. payload.php.jpg)
  const lower = clean.toLowerCase();
  for (const ext of DANGEROUS_EXTENSIONS) {
    if (lower.includes(ext)) {
      clean = clean.replace(new RegExp(ext.replace('.', '\\.'), 'gi'), '');
    }
  }

  // 5. Restrict to safe alphanumeric, underscores, hyphens, and single extension dot
  clean = clean.replace(/[^a-zA-Z0-9._-]/g, '_');

  return clean || 'sanitized_document';
}

/**
 * Validates file magic bytes (header signature) against known formats.
 */
export function validateMagicBytes(bytes: Uint8Array): {
  valid: boolean;
  detectedType?: string;
  error?: string;
} {
  if (!bytes || bytes.length < 4) {
    return { valid: false, error: 'File header is too short for signature inspection.' };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, detectedType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { valid: true, detectedType: 'image/png' };
  }

  // PDF: 25 50 44 46 (%PDF)
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { valid: true, detectedType: 'application/pdf' };
  }

  // WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, detectedType: 'image/webp' };
  }

  return { valid: false, error: 'File content signature does not match allowed clinical formats.' };
}

/**
 * Comprehensive clinical file validation function.
 */
export function validateClinicalFile(
  file: { name: string; size: number; type: string; bytes?: Uint8Array },
  options: FileValidationOptions = {}
): FileValidationResult {
  const maxSize = options.maxSizeInBytes ?? DEFAULT_MAX_FILE_SIZE;
  const allowedMimes = options.allowedMimeTypes ?? ALLOWED_CLINICAL_MIME_TYPES;
  const allowedExts = options.allowedExtensions ?? ALLOWED_CLINICAL_EXTENSIONS;

  // 1. File size check
  if (file.size <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }
  if (file.size > maxSize) {
    const sizeMb = (maxSize / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File exceeds maximum allowed size of ${sizeMb} MB.` };
  }

  // 2. Explicit SVG rejection (prevents stored XSS attacks)
  const rawNameLower = (file.name || '').toLowerCase();
  const declaredMime = (file.type || '').toLowerCase().trim();
  if (
    rawNameLower.endsWith('.svg') ||
    rawNameLower.includes('.svg.') ||
    declaredMime === 'image/svg+xml'
  ) {
    return {
      valid: false,
      error: 'SVG format is strictly prohibited due to client-side script execution risks.',
    };
  }

  // 3. Filename and extension inspection
  const sanitized = sanitizeFileName(file.name);
  const extMatch = sanitized.match(/\.[a-zA-Z0-9]+$/);
  const extension = extMatch ? extMatch[0].toLowerCase() : '';

  if (!extension || !allowedExts.includes(extension)) {
    return {
      valid: false,
      error: `Invalid file extension (${extension || 'none'}). Allowed: ${allowedExts.join(', ')}.`,
    };
  }

  // 4. MIME type check
  if (!allowedMimes.includes(declaredMime)) {
    return {
      valid: false,
      error: `Unsupported MIME type (${declaredMime}). Allowed: ${allowedMimes.join(', ')}.`,
    };
  }

  // 5. Magic byte verification (if byte buffer provided)
  if (file.bytes) {
    const headerCheck = validateMagicBytes(file.bytes);
    if (!headerCheck.valid) {
      return { valid: false, error: headerCheck.error };
    }
  }

  return {
    valid: true,
    sanitizedFileName: sanitized,
  };
}
