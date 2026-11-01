'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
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
  LogOut,
  X,
  PanelLeftClose,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  pendingVerificationsCount?: number;
  pendingOrganizationsCount?: number;
}

export function Sidebar({
  isOpen,
  onClose,
  pendingVerificationsCount = 0,
  pendingOrganizationsCount = 0,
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
          className="fixed inset-0 bg-[#071629]/60 backdrop-blur-md z-40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Persistent Elevated Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-gradient-to-b from-[#001E42] via-[#002654] to-[#001736] text-white flex flex-col transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-white/10 shadow-2xl`}
      >
        {/* Brand Header */}
        <div className="h-18 px-5 flex items-center justify-between border-b border-white/10 bg-white/[0.03] backdrop-blur-sm">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/logo-white.png"
              alt="HealthDastaan"
              width={140}
              height={89}
              className="h-9 w-auto object-contain group-hover:scale-102 transition-transform duration-200"
              priority
            />
            <span className="text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-full bg-[#00A896]/20 text-[#0ED2B0] border border-[#00A896]/30 shadow-xs">
              ADMIN
            </span>
          </Link>

          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors focus:outline-hidden"
            aria-label={isOpen ? 'Collapse navigation sidebar' : 'Close navigation sidebar'}
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-5 h-5 hidden lg:block text-slate-300 hover:text-white" />
            <X className="w-5 h-5 lg:hidden" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 px-3.5 py-6 overflow-y-auto space-y-1.5 scrollbar-thin">
          <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-[#8DA8DE]/70 mb-2">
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
                  : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ease-out ${
                  isActive
                    ? 'bg-white/15 text-white shadow-sm border border-white/15 backdrop-blur-md font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                {/* Active Indicator Bar */}
                {isActive && (
                  <div className="absolute left-0 top-2 bottom-2 w-1 bg-[#0ED2B0] rounded-r-full shadow-[0_0_8px_#0ED2B0]" />
                )}

                <div className="flex items-center gap-3 pl-1">
                  <span
                    className={
                      isActive ? 'text-[#0ED2B0]' : 'text-slate-400 group-hover:text-white'
                    }
                  >
                    {getIcon(item.iconName)}
                  </span>
                  <span>{item.name}</span>
                </div>

                {badgeCount !== null && badgeCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#00A896] text-white shadow-xs">
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Current Admin User Footer */}
        <div className="p-4 border-t border-white/10 bg-white/[0.03] backdrop-blur-sm space-y-3">
          <div className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-white/5 transition-colors">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#00A896] to-[#0B3C78] flex items-center justify-center font-bold text-xs text-white shadow-xs border border-white/20 shrink-0">
              {user?.name ? getInitials(user.name) : 'AD'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user?.name || 'Administrator'}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10 text-[#8DA8DE] truncate border border-white/10">
                  {roleConfig?.label || 'Super Admin'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-1.5 py-1 rounded-xl bg-white/[0.04] border border-white/5">
            <span className="text-[11px] font-medium text-slate-300">Appearance</span>
            <ThemeToggle showLabel className="text-white hover:bg-white/10 px-2 py-1 h-auto" />
          </div>

          <button
            type="button"
            onClick={() => setIsLogoutModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl text-slate-300 hover:text-white hover:bg-red-500/20 hover:border-red-500/40 border border-transparent transition-all duration-200"
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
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
