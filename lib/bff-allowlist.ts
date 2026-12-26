const UUID_PATTERN = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

export const VALID_ADMIN_ROLES = new Set([
  'admin',
  'super_admin',
  'verification_admin',
  'support_admin',
  'compliance_admin',
  'api_control_admin',
]);

export interface AdminAllowlistRule {
  methods: ReadonlyArray<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>;
  pattern: RegExp;
  requiresAuth: boolean;
}

/**
 * Strict server-side BFF allowlist for HealthDastaan Admin Portal.
 * Paths are normalized relative to /v1 (without leading /v1).
 */
export const ADMIN_PROXY_ALLOWLIST: ReadonlyArray<AdminAllowlistRule> = [
  // Auth
  { methods: ['POST'], pattern: /^\/auth\/login$/, requiresAuth: false },
  { methods: ['POST'], pattern: /^\/auth\/refresh$/, requiresAuth: false },
  { methods: ['POST'], pattern: /^\/auth\/logout$/, requiresAuth: false },
  { methods: ['GET'], pattern: /^\/auth\/me$/, requiresAuth: true },
  { methods: ['GET'], pattern: /^\/auth\/session$/, requiresAuth: true },
  { methods: ['GET'], pattern: /^\/auth\/sessions$/, requiresAuth: true },
  {
    methods: ['DELETE'],
    pattern: new RegExp(`^\\/auth\\/sessions\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  { methods: ['POST'], pattern: /^\/auth\/sessions\/sign-out-others$/, requiresAuth: true },
  {
    methods: ['POST'],
    pattern: /^\/auth\/mfa\/(?:setup(?:\/verify)?|challenge)$/,
    requiresAuth: false,
  },
  { methods: ['POST'], pattern: /^\/auth\/mfa\/recovery-codes\/regenerate$/, requiresAuth: true },

  // Admin: Users
  { methods: ['GET'], pattern: /^\/admin\/users$/, requiresAuth: true },
  {
    methods: ['GET'],
    pattern: new RegExp(`^\\/admin\\/users\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['PATCH'],
    pattern: new RegExp(`^\\/admin\\/users\\/${UUID_PATTERN}\\/status$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['POST'],
    pattern: new RegExp(`^\\/admin\\/users\\/${UUID_PATTERN}\\/revoke-tokens$`, 'i'),
    requiresAuth: true,
  },

  // Admin: Admins
  { methods: ['GET', 'POST'], pattern: /^\/admin\/admins$/, requiresAuth: true },
  {
    methods: ['PATCH', 'DELETE'],
    pattern: new RegExp(`^\\/admin\\/admins\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['POST'],
    pattern: new RegExp(`^\\/admin\\/admins\\/${UUID_PATTERN}\\/sessions\\/revoke$`, 'i'),
    requiresAuth: true,
  },
  { methods: ['PATCH'], pattern: /^\/admin\/me\/name$/, requiresAuth: true },

  // Admin: Feature Flags & System Settings
  { methods: ['GET'], pattern: /^\/admin\/feature-flags$/, requiresAuth: true },
  {
    methods: ['PATCH'],
    pattern: /^\/admin\/feature-flags\/[a-zA-Z0-9_.-]+$/,
    requiresAuth: true,
  },
  { methods: ['GET'], pattern: /^\/admin\/settings$/, requiresAuth: true },
  {
    methods: ['PATCH'],
    pattern: /^\/admin\/settings\/[a-zA-Z0-9_.-]+$/,
    requiresAuth: true,
  },

  // Admin: Audit Logs
  { methods: ['GET'], pattern: /^\/admin\/audit-logs$/, requiresAuth: true },

  // Admin: Payments (read-only)
  { methods: ['GET'], pattern: /^\/admin\/payments$/, requiresAuth: true },

  // Admin: Practitioner Reference & Capabilities
  {
    methods: ['GET'],
    pattern: /^\/reference\/practitioner-categories$/,
    requiresAuth: true,
  },
  {
    methods: ['GET'],
    pattern: /^\/admin\/reference\/practitioner-categories$/,
    requiresAuth: true,
  },
  {
    methods: ['PATCH'],
    pattern: /^\/admin\/reference\/practitioner-categories\/[a-zA-Z0-9_-]+\/capabilities$/,
    requiresAuth: true,
  },
  {
    methods: ['PATCH'],
    pattern: /^\/admin\/reference\/practitioner-categories\/[a-zA-Z0-9_-]+\/active$/,
    requiresAuth: true,
  },

  // Admin: Profile Change Requests
  { methods: ['GET'], pattern: /^\/admin\/profile-change-requests$/, requiresAuth: true },
  {
    methods: ['PATCH'],
    pattern: new RegExp(
      `^\\/admin\\/profile-change-requests\\/${UUID_PATTERN}\\/(?:approve|reject)$`,
      'i'
    ),
    requiresAuth: true,
  },

  // Admin: Practitioner Verification (UC-04)
  { methods: ['GET'], pattern: /^\/admin\/practitioners$/, requiresAuth: true },
  {
    methods: ['GET'],
    pattern: new RegExp(`^\\/admin\\/practitioners\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['GET'],
    pattern: new RegExp(
      `^\\/admin\\/practitioners\\/${UUID_PATTERN}\\/credentials\\/${UUID_PATTERN}$`,
      'i'
    ),
    requiresAuth: true,
  },
  {
    methods: ['POST'],
    pattern: new RegExp(
      `^\\/admin\\/practitioners\\/${UUID_PATTERN}\\/(?:pmdc-register-check|approve|reject|revoke)$`,
      'i'
    ),
    requiresAuth: true,
  },

  // Admin: Organizations
  { methods: ['GET'], pattern: /^\/admin\/organizations$/, requiresAuth: true },
  {
    methods: ['GET'],
    pattern: new RegExp(`^\\/admin\\/organizations\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['PATCH'],
    pattern: new RegExp(`^\\/admin\\/organizations\\/${UUID_PATTERN}\\/status$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['PATCH'],
    pattern: new RegExp(`^\\/admin\\/api-clients\\/${UUID_PATTERN}\\/(?:suspend|restore)$`, 'i'),
    requiresAuth: true,
  },

  // Identity / MPI Governance
  { methods: ['GET'], pattern: /^\/identity\/review-tasks$/, requiresAuth: true },
  {
    methods: ['GET'],
    pattern: new RegExp(`^\\/identity\\/review-tasks\\/${UUID_PATTERN}$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['POST'],
    pattern: new RegExp(`^\\/identity\\/review-tasks\\/${UUID_PATTERN}\\/resolve$`, 'i'),
    requiresAuth: true,
  },
  { methods: ['POST'], pattern: /^\/identity\/detect-duplicates$/, requiresAuth: true },
  { methods: ['POST'], pattern: /^\/identity\/merge$/, requiresAuth: true },
  {
    methods: ['POST'],
    pattern: new RegExp(`^\\/identity\\/merge\\/${UUID_PATTERN}\\/undo$`, 'i'),
    requiresAuth: true,
  },
  {
    methods: ['GET'],
    pattern: new RegExp(
      `^\\/identity\\/patients\\/${UUID_PATTERN}\\/(?:merge-history|records)$`,
      'i'
    ),
    requiresAuth: true,
  },
  { methods: ['POST'], pattern: /^\/identity\/move-record$/, requiresAuth: true },
];

export function matchAdminProxyRoute(
  segments: string[],
  method: string
): { allowed: true; subPath: string; requiresAuth: boolean } | { allowed: false } {
  if (!Array.isArray(segments) || segments.length === 0) {
    return { allowed: false };
  }

  for (const seg of segments) {
    if (
      !seg ||
      seg === '.' ||
      seg === '..' ||
      seg.includes('..') ||
      seg.includes('\\') ||
      seg.includes('://') ||
      seg.includes('\0')
    ) {
      return { allowed: false };
    }
  }

  const normalizedSegments = segments[0] === 'v1' ? segments.slice(1) : segments;
  if (normalizedSegments.length === 0) return { allowed: false };

  const subPath = `/${normalizedSegments.join('/')}`;
  const upperMethod = method.toUpperCase() as AdminAllowlistRule['methods'][number];

  for (const rule of ADMIN_PROXY_ALLOWLIST) {
    if (rule.methods.includes(upperMethod) && rule.pattern.test(subPath)) {
      return {
        allowed: true,
        subPath,
        requiresAuth: rule.requiresAuth,
      };
    }
  }

  return { allowed: false };
}
