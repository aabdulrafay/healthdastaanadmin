'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { getInitials } from '@/lib/utils';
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
};

export function Header({ onToggleSidebar, isSidebarOpen = true }: HeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const currentMeta = PAGE_TITLES[pathname] || {
    title: 'HealthDastaan Administration',
    subtitle: 'Clinical portal operations and security console',
  };

  return (
    <header className="h-16 px-4 sm:px-8 bg-white/80 dark:bg-[#070D18]/80 backdrop-blur-2xl border-b border-slate-200/70 dark:border-[#1E3046]/80 sticky top-0 z-30 flex items-center justify-between shadow-[0_1px_12px_rgba(0,0,0,0.03)] transition-all duration-300">
      {/* Left: Sidebar Toggle & Page Title */}
      <div className="flex items-center gap-3.5">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-[#002654] dark:hover:text-white bg-slate-100/70 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/[0.12] border border-slate-200/60 dark:border-white/10 active:scale-95 transition-all duration-200 focus:outline-hidden focus:ring-2 focus:ring-[#00A896]/30 shadow-xs"
          aria-label={isSidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
          title={isSidebarOpen ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4.5 h-4.5 text-[#002654] dark:text-[#ABC7FE]" />
          ) : (
            <PanelLeftOpen className="w-4.5 h-4.5 text-[#002654] dark:text-[#ABC7FE]" />
          )}
        </button>

        <div>
          <span className="text-[10px] font-bold text-[#00A896] dark:text-[#0ED2B0] uppercase tracking-wider block leading-none mb-0.5">
            Admin Portal
          </span>
          <h1 className="text-base sm:text-lg font-extrabold text-[#002654] dark:text-[#F1F5F9] tracking-tight leading-tight">
            {currentMeta.title}
          </h1>
        </div>
      </div>

      {/* Right: Operational Status, Theme Toggle & Admin User Pill */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Apple-grade Service Health Status Pill */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Operational</span>
        </div>

        {/* Theme Mode Toggle Pill */}
        <ThemeToggle />

        {/* User Pill */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200/80 dark:border-[#1E3046]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#002654] to-[#00A896] text-white flex items-center justify-center font-bold text-xs shadow-xs border border-white/20">
            {user?.name ? getInitials(user.name) : 'AD'}
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-xs font-bold text-[#121D27] dark:text-[#F1F5F9] leading-none">
              {user?.name || 'Admin'}
            </p>
            <p className="text-[10px] text-[#737781] dark:text-[#CBD5E1] font-medium capitalize mt-0.5">
              {user?.role.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
