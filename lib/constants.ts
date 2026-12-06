import { AdminRole } from '@/types/auth';

export const API_BASE_URL =
  typeof window !== 'undefined'
    ? '/api/proxy'
    : process.env.INTERNAL_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      'https://api.healthdastaan.com/v1';

export const INTERNAL_API_BASE_URL =
  process.env.INTERNAL_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'https://api.healthdastaan.com/v1';

export interface RoleConfig {
  label: string;
  badgeColor: string;
  description: string;
  accessibleRoutes: string[];
}

export const ROLE_CONFIGS: Record<AdminRole, RoleConfig> = {
  super_admin: {
    label: 'Super Admin',
    badgeColor: 'bg-hd-primary text-hd-primary-foreground border-hd-info',
    description:
      'Unrestricted enterprise control across all clinical systems, admins, and services.',
    accessibleRoutes: [
      '/',
      '/users',
      '/verification',
      '/organizations',
      '/feature-flags',
      '/audit-logs',
      '/admins',
      '/identity',
    ],
  },
  verification_admin: {
    label: 'Verification Admin',
    badgeColor: 'bg-hd-secondary/15 text-hd-secondary border-hd-secondary/30',
    description: 'Manages doctor credentials, PMDC validity, and clinic licensing reviews.',
    accessibleRoutes: ['/', '/verification', '/organizations', '/users', '/identity'],
  },
  support_admin: {
    label: 'Support Admin',
    badgeColor: 'bg-hd-secondary/15 text-hd-secondary border-hd-secondary/30',
    description: 'Handles patient and doctor accounts, session resets, and user status controls.',
    accessibleRoutes: ['/', '/users', '/identity'],
  },
  compliance_admin: {
    label: 'Compliance Admin',
    badgeColor: 'bg-hd-surface-muted/15 text-hd-success border-hd-success/30',
    description: 'Inspects regulatory compliance, audit logs, and data integrity.',
    accessibleRoutes: ['/', '/audit-logs'],
  },
  api_control_admin: {
    label: 'API Control Admin',
    badgeColor: 'bg-hd-info-background/15 text-hd-info border-hd-info-background/30',
    description: 'Controls real-time feature flags, rate limits, and endpoint kill-switches.',
    accessibleRoutes: ['/', '/feature-flags'],
  },
};

export interface NavItem {
  name: string;
  href: string;
  iconName: string;
  allowedRoles: AdminRole[];
  badgeCountKey?:
    'pendingVerifications' | 'pendingOrganizations' | 'criticalAlerts' | 'pendingIdentityTasks';
}

export const NAV_ITEMS: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/',
    iconName: 'LayoutDashboard',
    allowedRoles: [
      'super_admin',
      'verification_admin',
      'support_admin',
      'compliance_admin',
      'api_control_admin',
    ],
  },
  {
    name: 'User Management',
    href: '/users',
    iconName: 'Users',
    allowedRoles: ['super_admin', 'support_admin', 'verification_admin'],
  },
  {
    name: 'Identity & Merges',
    href: '/identity',
    iconName: 'Fingerprint',
    allowedRoles: ['super_admin', 'verification_admin', 'support_admin'],
    badgeCountKey: 'pendingIdentityTasks',
  },
  {
    name: 'Practitioner Verification',
    href: '/verification',
    iconName: 'Stethoscope',
    allowedRoles: ['super_admin', 'verification_admin'],
    badgeCountKey: 'pendingVerifications',
  },
  {
    name: 'Organizations',
    href: '/organizations',
    iconName: 'Building2',
    allowedRoles: ['super_admin', 'verification_admin'],
    badgeCountKey: 'pendingOrganizations',
  },
  {
    name: 'Feature Flags & APIs',
    href: '/feature-flags',
    iconName: 'Sliders',
    allowedRoles: ['super_admin', 'api_control_admin'],
  },
  {
    name: 'Audit Logs',
    href: '/audit-logs',
    iconName: 'ShieldCheck',
    allowedRoles: ['super_admin', 'compliance_admin'],
  },
  {
    name: 'Security',
    href: '/security',
    iconName: 'LockKeyhole',
    allowedRoles: [
      'super_admin',
      'verification_admin',
      'support_admin',
      'compliance_admin',
      'api_control_admin',
    ],
  },
  {
    name: 'Admin Governance',
    href: '/admins',
    iconName: 'LockKeyhole',
    allowedRoles: ['super_admin'],
  },
];
