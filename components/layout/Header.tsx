'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { getInitials } from '@/lib/utils';
import messages from '@/messages/en.json';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen?: boolean;
}

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Clinical Command Dashboard',
    subtitle: 'System overview, user registrations & pending verifications',
  },
  '/identity': messages.navigation.identity,
  '/security': messages.navigation.security,
  '/users': {
    title: 'User Management & Sessions',
    subtitle: 'Manage patient and doctor accounts, and active login sessions',
  },
  '/verification': {
    title: 'Practitioner Credential Verification',
    subtitle: 'Doctor license validation, medical degrees & credential review',
  },
  '/organizations': {
    title: 'Healthcare Organizations & Facilities',
    subtitle: 'Manage hospitals, clinics, diagnostic labs & partner clients',
  },
  '/feature-flags': {
    title: 'Feature Flags & API Control',
    subtitle: 'Live feature controls, service maintenance, and rollout settings',
  },
  '/audit-logs': {
    title: 'System Audit Logs & Compliance',
    subtitle: 'Secure activity log of administrative decisions and security events',
  },
  '/admins': {
    title: 'Admin Governance & Privileges',
    subtitle: 'Super Admin accounts, access permissions, and departmental roles',
  },
  '/change-requests': {
    title: 'Profile Change Requests',
    subtitle: 'Review locked identity, licensing, and qualification change submissions',
  },
  '/categories': {
    title: 'Practitioner Categories & Capabilities',
    subtitle: 'Review clinical category capabilities and prescribing permissions',
  },
  '/payments': {
    title: 'Appointment Payments (Read-Only)',
    subtitle: 'Inspect test-mode online and pay-at-clinic settlement records',
  },
  '/account': {
    title: 'My Account & Active Sessions',
    subtitle: 'Manage your administrator display name and signed-in devices',
  },
};

export function Header({ onToggleSidebar, isSidebarOpen = true }: HeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const currentMeta = PAGE_TITLES[pathname] || {
    title: 'HealthDastaan Administration',
    subtitle: 'Clinical portal operations and security console',
  };

  return (
    <header className="h-16 px-4 sm:px-8 bg-hd-surface/80 dark:bg-hd-surface-muted/80 backdrop-blur-2xl border-b border-hd-border/70 dark:border-hd-border/80 sticky top-0 z-30 flex items-center justify-between shadow-hd-floating transition-all duration-300">
      {/* Left: Sidebar Toggle & Page Title */}
      <div className="flex items-center gap-3.5">
        <button
          onClick={onToggleSidebar}
          className="min-h-hd-target min-w-hd-target flex items-center justify-center p-2 rounded-xl text-hd-text-secondary dark:text-hd-text-secondary hover:text-hd-primary dark:hover:text-hd-primary-foreground bg-hd-surface-muted/70 dark:bg-hd-text-primary/[0.06] hover:bg-hd-surface-muted/80 dark:hover:bg-hd-surface/[0.12] border border-hd-border/60 dark:border-hd-border/40 active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring shadow-xs"
          aria-label={isSidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
          title={isSidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4.5 h-4.5 text-hd-primary dark:text-hd-info" />
          ) : (
            <PanelLeftOpen className="w-4.5 h-4.5 text-hd-primary dark:text-hd-info" />
          )}
        </button>

        <div>
          <span className="text-hd-caption font-bold text-hd-secondary dark:text-hd-secondary uppercase tracking-wider block leading-none mb-0.5">
            Admin Portal
          </span>
          <h1 className="text-hd-body sm:text-hd-h3 font-extrabold text-hd-primary dark:text-hd-text-primary tracking-tight leading-tight">
            {currentMeta.title}
          </h1>
        </div>
      </div>

      {/* Right: Operational Status, Theme Toggle & Admin User Pill */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Apple-grade Service Health Status Pill */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-hd-success/10 dark:bg-hd-success/15 border border-hd-success/20 text-hd-caption font-semibold text-hd-success dark:text-hd-success shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-hd-success animate-pulse" />
          <span>Operational</span>
        </div>

        {/* Theme Mode Toggle Pill */}
        <ThemeToggle />

        {/* User Pill -> My Account */}
        <Link
          href="/account"
          className="min-h-hd-target flex items-center gap-2.5 pl-3 pr-1.5 py-1 border-l border-hd-border/80 dark:border-hd-border rounded-lg hover:bg-hd-surface-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring transition-colors"
        >
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-hd-primary to-hd-secondary text-hd-primary-foreground flex items-center justify-center font-bold text-hd-caption shadow-xs border border-hd-border/20"
          >
            {user?.name && user.name !== 'Name not set' ? getInitials(user.name) : 'AD'}
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-hd-caption font-bold text-hd-text-primary dark:text-hd-text-primary leading-none">
              {user?.name || 'Name not set'}
            </p>
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary font-medium capitalize mt-0.5">
              {user?.role.replace('_', ' ')}
            </p>
          </div>
          <span className="sr-only">My Account</span>
        </Link>
      </div>
    </header>
  );
}
