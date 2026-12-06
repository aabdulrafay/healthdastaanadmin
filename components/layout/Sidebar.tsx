'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { NAV_ITEMS, ROLE_CONFIGS } from '@/lib/constants';
import { getInitials } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Sliders,
  ShieldCheck,
  LockKeyhole,
  Building2,
  Fingerprint,
  LogOut,
  X,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  pendingVerificationsCount?: number;
  pendingOrganizationsCount?: number;
  pendingIdentityTasksCount?: number;
}

export function Sidebar({
  isOpen,
  onClose,
  pendingVerificationsCount = 0,
  pendingOrganizationsCount = 0,
  pendingIdentityTasksCount = 0,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout, isSuperAdmin } = useAuth();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setIsLogoutModalOpen(false);
    }
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'LayoutDashboard':
        return <LayoutDashboard className="w-5 h-5" />;
      case 'Users':
        return <Users className="w-5 h-5" />;
      case 'Fingerprint':
        return <Fingerprint className="w-5 h-5" />;
      case 'Stethoscope':
        return <Stethoscope className="w-5 h-5" />;
      case 'Sliders':
        return <Sliders className="w-5 h-5" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5" />;
      case 'LockKeyhole':
        return <LockKeyhole className="w-5 h-5" />;
      case 'Building2':
        return <Building2 className="w-5 h-5" />;
      default:
        return <LayoutDashboard className="w-5 h-5" />;
    }
  };

  const filteredNavItems = NAV_ITEMS.filter((item) => {
    if (isSuperAdmin) return true;
    if (!user) return false;
    const userRoles = [user.role, ...(user.additionalRoles || [])];
    return item.allowedRoles.some((r) => userRoles.includes(r));
  });

  const roleConfig = user?.role ? ROLE_CONFIGS[user.role] : null;

  return (
    <>
      {/* Mobile Backdrop with Blur */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-hd-surface-muted/60 backdrop-blur-md z-40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Persistent Elevated Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-hd-surface-muted/95 dark:bg-hd-surface-muted/95 backdrop-blur-2xl text-hd-primary-foreground flex flex-col transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-hd-border/10 shadow-hd-floating`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-hd-border/10 bg-hd-surface/[0.02] backdrop-blur-md">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/logo-white.png"
              alt="HealthDastaan"
              width={140}
              height={89}
              className="h-8.5 w-auto object-contain group-hover:scale-102 transition-transform duration-200"
              priority
            />
            <span className="text-hd-caption font-extrabold tracking-widest px-2 py-0.5 rounded-full bg-hd-secondary/20 text-hd-secondary border border-hd-secondary/30 shadow-hd-floating">
              ADMIN
            </span>
          </Link>

          {/* Mobile-only dismiss button (desktop uses the single top header navigator) */}
          <button
            onClick={onClose}
            className="text-hd-text-secondary hover:text-hd-primary-foreground p-1.5 rounded-xl hover:bg-hd-surface/10 active:scale-95 transition-all focus:outline-hidden lg:hidden"
            aria-label="Close navigation sidebar"
            title="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 px-3.5 py-5 overflow-y-auto space-y-1.5 scrollbar-thin">
          <p className="px-3 text-hd-caption font-bold uppercase tracking-wider text-hd-info/70 mb-2">
            Governance Modules
          </p>

          {filteredNavItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            const badgeCount =
              item.badgeCountKey === 'pendingVerifications'
                ? pendingVerificationsCount
                : item.badgeCountKey === 'pendingOrganizations'
                  ? pendingOrganizationsCount
                  : item.badgeCountKey === 'pendingIdentityTasks'
                    ? pendingIdentityTasksCount
                    : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-hd-body-small font-medium transition-all duration-200 ease-out group ${
                  isActive
                    ? 'bg-gradient-to-r from-white/[0.14] to-white/[0.06] text-hd-primary-foreground shadow-sm border border-hd-border/15 backdrop-blur-md font-semibold'
                    : 'text-hd-text-secondary/90 hover:text-hd-primary-foreground hover:bg-hd-surface/[0.06]'
                }`}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <div className="absolute left-0 top-2 bottom-2 w-1 bg-hd-secondary rounded-r-full shadow-hd-floating" />
                )}

                <div className="flex items-center gap-3 pl-1">
                  <span
                    className={
                      isActive
                        ? 'text-hd-secondary'
                        : 'text-hd-text-secondary group-hover:text-hd-primary-foreground transition-colors'
                    }
                  >
                    {getIcon(item.iconName)}
                  </span>
                  <span>{item.name}</span>
                </div>

                {badgeCount !== null && badgeCount > 0 && (
                  <span className="px-2 py-0.5 text-hd-caption font-bold rounded-full bg-hd-secondary text-hd-primary-foreground shadow-hd-floating">
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Current Admin User Footer */}
        <div className="p-3.5 border-t border-hd-border/10 bg-hd-surface/[0.02] backdrop-blur-md space-y-2.5">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-hd-surface/[0.04] border border-hd-border/5">
            <div className="w-8.5 h-8.5 rounded-full bg-gradient-to-tr from-hd-secondary to-hd-primary flex items-center justify-center font-bold text-hd-caption text-hd-primary-foreground shadow-xs border border-hd-border/20 shrink-0">
              {user?.name ? getInitials(user.name) : 'AD'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-hd-caption font-semibold text-hd-primary-foreground truncate">
                {user?.name || 'Administrator'}
              </p>
              <span className="inline-block text-hd-caption font-medium px-2 py-0.2 rounded-full bg-hd-surface/10 text-hd-info truncate border border-hd-border/10 mt-0.5">
                {roleConfig?.label || 'Super Admin'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-hd-caption font-semibold rounded-xl text-hd-text-secondary hover:text-hd-primary-foreground hover:bg-hd-danger/20 hover:border-hd-danger/30 border border-transparent active:scale-98 transition-all duration-200"
          >
            <LogOut className="w-3.5 h-3.5 text-hd-danger" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>

      <ConfirmDialog
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Sign Out"
        description="Are you sure you want to end your administrative session for the HealthDastaan Admin Portal? Any unsaved changes will be discarded."
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        type="danger"
        isLoading={isLoggingOut}
        requireReason={false}
      />
    </>
  );
}
