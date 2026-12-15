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
  House,
  Users,
  Stethoscope,
  Sliders,
  ShieldCheck,
  LockKeyhole,
  Building2,
  Fingerprint,
  FileCheck2,
  Tags,
  CreditCard,
  UserRound,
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
      case 'House':
      case 'LayoutDashboard':
        return <House className="w-5 h-5" />;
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
      case 'FileCheck2':
        return <FileCheck2 className="w-5 h-5" />;
      case 'Tags':
        return <Tags className="w-5 h-5" />;
      case 'CreditCard':
        return <CreditCard className="w-5 h-5" />;
      case 'UserRound':
      case 'UserCog':
        return <UserRound className="w-5 h-5" />;
      default:
        return <House className="w-5 h-5" />;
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
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-hd-primary text-hd-primary-foreground dark:bg-hd-surface-muted dark:text-hd-text-primary backdrop-blur-2xl flex flex-col transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-hd-border/20 shadow-hd-floating`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/15 bg-black/10 backdrop-blur-md">
          <Link
            href="/"
            className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-accent dark:focus-visible:outline-hd-focus-ring"
          >
            <Image
              src="/logo-white.png"
              alt="HealthDastaan"
              width={140}
              height={89}
              className="h-8.5 w-auto object-contain group-hover:scale-102 transition-transform duration-200"
              priority
            />
            <span className="text-hd-caption font-extrabold tracking-widest px-2 py-0.5 rounded-full bg-hd-accent text-hd-accent-foreground border border-hd-accent/40 shadow-hd-floating">
              ADMIN
            </span>
          </Link>

          {/* Mobile-only dismiss button (desktop uses the single top header navigator) */}
          <button
            onClick={onClose}
            className="min-h-hd-target min-w-hd-target flex items-center justify-center text-hd-primary-foreground hover:text-hd-primary-foreground p-1.5 rounded-xl hover:bg-hd-surface/10 active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-accent dark:focus-visible:outline-hd-focus-ring lg:hidden"
            aria-label="Close navigation sidebar"
            title="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 px-3.5 py-5 overflow-y-auto space-y-1.5 scrollbar-thin">
          <p className="px-3 text-hd-caption font-bold uppercase tracking-wider text-hd-accent dark:text-hd-accent-foreground mb-2">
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
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`relative min-h-hd-target flex items-center justify-between px-3.5 py-2.5 rounded-xl text-hd-body-small font-medium transition-all duration-200 ease-out group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-accent dark:focus-visible:outline-hd-focus-ring ${
                  isActive
                    ? 'bg-hd-surface/15 text-hd-primary-foreground dark:text-hd-text-primary shadow-sm border border-hd-border/40 backdrop-blur-md font-semibold'
                    : 'text-hd-primary-foreground dark:text-hd-text-secondary hover:bg-hd-surface/10'
                }`}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <div className="absolute start-0 top-2 bottom-2 w-1 bg-hd-accent dark:bg-hd-secondary rounded-r-full shadow-hd-floating" />
                )}

                <div className="flex items-center gap-3 ps-1">
                  <span
                    className={
                      isActive
                        ? 'text-hd-accent dark:text-hd-accent-foreground'
                        : 'text-hd-primary-foreground dark:text-hd-text-secondary transition-colors'
                    }
                  >
                    {getIcon(item.iconName)}
                  </span>
                  <span>{item.name}</span>
                </div>

                {badgeCount !== null && badgeCount > 0 && (
                  <span className="px-2 py-0.5 text-hd-caption font-bold rounded-full bg-hd-accent text-hd-accent-foreground shadow-hd-floating">
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Current Admin User Footer */}
        <div className="p-3.5 border-t border-white/15 bg-black/15 backdrop-blur-md space-y-2.5">
          <Link
            href="/account"
            className="min-h-hd-target flex items-center gap-3 p-2 rounded-xl bg-hd-surface/10 border border-hd-border/30 hover:bg-hd-surface/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-accent dark:focus-visible:outline-hd-focus-ring transition-colors"
          >
            <div className="w-8.5 h-8.5 rounded-full bg-hd-secondary text-hd-secondary-foreground flex items-center justify-center font-bold text-hd-caption shadow-xs border border-hd-border/30 shrink-0">
              {user?.name && user.name !== 'Name not set' ? getInitials(user.name) : 'AD'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-hd-caption font-semibold text-hd-primary-foreground dark:text-hd-text-primary truncate">
                {user?.name || 'Name not set'}
              </p>
              <span className="inline-block text-hd-caption font-semibold px-2 py-0.5 rounded-full bg-hd-accent text-hd-accent-foreground truncate border border-hd-accent/40 mt-0.5">
                {roleConfig?.label || 'Super Admin'}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            className="min-h-hd-target w-full flex items-center justify-center gap-2 px-3 py-2 text-hd-caption font-semibold rounded-xl text-hd-primary-foreground dark:text-hd-text-primary bg-hd-surface/10 hover:bg-hd-destructive-fill hover:text-hd-destructive-foreground border border-hd-border/30 active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-accent dark:focus-visible:outline-hd-focus-ring transition-all duration-200"
          >
            <LogOut className="w-3.5 h-3.5" />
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
