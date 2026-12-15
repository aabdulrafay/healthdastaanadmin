import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'hd-display',
        'hd-h1',
        'hd-h2',
        'hd-h3',
        'hd-body',
        'hd-body-small',
        'hd-caption',
        'hd-label',
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}

export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const formatted = new Intl.DateTimeFormat('en-GB', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Karachi',
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
    return `${formatted} PKT`;
  } catch {
    return dateString;
  }
}

export function formatSimpleDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  try {
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString);
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: dateOnly ? 'UTC' : 'Asia/Karachi',
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatTimeAgo(dateString: string | undefined): string {
  if (!dateString) return 'Never';
  try {
    const now = new Date().getTime();
    const then = new Date(dateString).getTime();
    const diffSeconds = Math.floor((now - then) / 1000);

    if (diffSeconds < 60) return `${Math.max(1, diffSeconds)}s ago`;
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `${diffDays}d ago`;
    return formatSimpleDate(dateString);
  } catch {
    return dateString;
  }
}

export function getInitials(name: string): string {
  if (!name) return 'HD';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatStatus(status: string | undefined): string {
  if (!status) return 'Not Provided';
  const map: Record<string, string> = {
    active: 'Active',
    pending_verification: 'Pending Verification',
    pending: 'Pending Review',
    suspended: 'Suspended',
    blocked: 'Blocked',
    locked: 'Locked',
    verified: 'Verified',
    unverified: 'Unverified',
    rejected: 'Rejected',
    confirmed_same: 'Same Patient Confirmed',
    confirmed_different: 'Different Patients',
    dismissed: 'Dismissed',
    deactivated: 'Deactivated',
    open: 'Open',
  };
  return (
    map[status.toLowerCase()] || status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function formatRole(role: string | undefined): string {
  if (!role) return 'Not Assigned';
  const map: Record<string, string> = {
    super_admin: 'Super Administrator',
    support_admin: 'Support Administrator',
    verification_admin: 'Verification Administrator',
    compliance_admin: 'Compliance Administrator',
    analyst: 'Data Analyst',
    api_control_admin: 'API Control Administrator',
    admin: 'Administrator',
    practitioner: 'Medical Practitioner',
    patient: 'Patient',
    both: 'Dual Role (Doctor + Patient)',
  };
  return (
    map[role.toLowerCase()] || role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function formatSignal(signal: string | undefined): string {
  if (!signal) return 'Unknown Signal';
  const map: Record<string, string> = {
    cnic_hash: 'National Identity (CNIC)',
    cnicMatch: 'National Identity (CNIC)',
    phone_hash: 'Mobile Phone',
    phoneMatch: 'Mobile Phone',
    passportMatch: 'Passport',
    dob: 'Date of Birth',
    name: 'Full Name',
    demographicMatch: 'Demographic Similarity',
    cnicConflict: 'CNIC Discrepancy',
  };
  return map[signal] || signal.replace(/_/g, ' ');
}

export function formatActionCode(actionCode: string | undefined): string {
  if (!actionCode) return 'System Action';
  const map: Record<string, string> = {
    'auth.login': 'User Sign-In',
    'auth.login_failure': 'Sign-In Failed',
    'auth.logout': 'User Sign-Out',
    USER_BLOCKED: 'User Blocked',
    USER_SUSPENDED: 'User Suspended',
    USER_ACTIVATED: 'User Activated',
    USER_UNBLOCKED: 'User Restored',
    USER_TOKENS_REVOKED: 'Sessions Revoked',
    ALL_SESSIONS_REVOKED: 'All Sessions Terminated',
    ADMIN_CREATED: 'Administrator Created',
    ADMIN_DEACTIVATED: 'Administrator Deactivated',
    ADMIN_UPDATED: 'Administrator Updated',
    ADMIN_DELETED: 'Administrator Removed',
    FEATURE_FLAG_ENABLED: 'Feature Flag Enabled',
    FEATURE_FLAG_DISABLED: 'Feature Flag Disabled',
    FEATURE_FLAG_UPDATED: 'Feature Flag Updated',
    VERIFICATION_APPROVED: 'License Approved',
    VERIFICATION_REJECTED: 'License Rejected',
    PATIENT_MERGE: 'Patient Identities Merged',
    PATIENT_MERGE_UNDO: 'Patient Merge Reversed',
    RECORD_MOVE: 'Clinical Record Reassigned',
  };
  return map[actionCode] || actionCode.replace(/_/g, ' ');
}

export function formatFallback(val: string | null | undefined, fallback = 'Not Provided'): string {
  if (!val || val === 'null' || val === 'undefined') return fallback;
  return val;
}

/**
 * Sanitizes exceptions to produce concise, human-readable, actionable error messages.
 * Prevents technical stack traces, corrupted characters, or JavaScript TypeErrors
 * (e.g. "Cannot use 'in' operator") from reaching healthcare administrators.
 */
export function formatUserFacingError(
  err: unknown,
  fallbackMessage = 'An unexpected error occurred. Please try again.'
): string {
  if (!err) return fallbackMessage;

  if (err instanceof Error) {
    const msg = err.message || '';

    // Guard against JavaScript runtime errors, JSON parse issues, or binary garbage
    if (
      msg.includes("Cannot use 'in' operator") ||
      msg.includes('Unexpected token') ||
      msg.includes('is not valid JSON') ||
      msg.startsWith('TypeError') ||
      msg.startsWith('SyntaxError') ||
      /[\x00-\x08\x0E-\x1F\uFFFD]/.test(msg)
    ) {
      return 'The healthcare server returned an unparseable response. Please refresh the page to verify current facility status.';
    }

    if (
      msg.includes('Failed to fetch') ||
      msg.includes('NetworkError') ||
      msg.includes('Network request failed')
    ) {
      return 'Network communication failed. Please verify your connection and try again.';
    }

    // Strip internal code references or technical words
    if (msg.includes('Prisma') || msg.includes('PostgreSQL') || msg.includes('P2002')) {
      return 'The operation could not be completed due to a database constraint restriction.';
    }

    return msg.trim() || fallbackMessage;
  }

  if (typeof err === 'string' && err.trim()) {
    if (/[\x00-\x08\x0E-\x1F\uFFFD]/.test(err)) {
      return fallbackMessage;
    }
    return err.trim();
  }

  return fallbackMessage;
}
