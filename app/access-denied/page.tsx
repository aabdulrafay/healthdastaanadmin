'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/hooks/useAuth';

export default function AccessDeniedPage() {
  const { user, logout } = useAuth();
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

  return (
    <div className="min-h-screen bg-[#F7F9FF] flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-100/40 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl p-8 border border-slate-200/80 shadow-[0_8px_32px_rgba(0,38,84,0.06)] ring-1 ring-black/5 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#BA1A1A] flex items-center justify-center mx-auto border border-red-200/80 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-[#002654] tracking-tight">
            Access Restricted
          </h1>
          <p className="text-xs text-[#BA1A1A] font-semibold uppercase tracking-wider">
            Administrative Role Clearance Required
          </p>
          <p className="text-sm text-[#434750] leading-relaxed pt-1">
            Your account ({user?.email || 'Logged in user'}) does not have the necessary
            administrative privileges to access this HealthDastaan console.
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 text-xs text-[#737781] text-left">
          <p className="font-semibold text-[#121D27]">Required Role:</p>
          <p className="mt-0.5">
            super_admin, verification_admin, support_admin, compliance_admin, or api_control_admin.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/" className="w-full sm:w-auto">
            <Button
              variant="primary"
              size="md"
              className="w-full rounded-xl"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Dashboard
            </Button>
          </Link>
          <Button
            variant="outline"
            size="md"
            onClick={() => setIsLogoutModalOpen(true)}
            className="w-full sm:w-auto rounded-xl"
            leftIcon={<LogOut className="w-4 h-4 text-red-500" />}
          >
            Sign Out
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Sign Out"
        description="Are you sure you want to end your administrative session for the HealthDastaan Admin Portal?"
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        type="danger"
        isLoading={isLoggingOut}
        requireReason={false}
      />
    </div>
  );
}
