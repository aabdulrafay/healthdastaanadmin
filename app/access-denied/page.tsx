'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/ui/States';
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
    <div className="min-h-screen bg-hd-background flex flex-col justify-center items-center p-6 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-hd-danger-background/40 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-md w-full bg-hd-surface/95 backdrop-blur-xl rounded-3xl p-8 border border-hd-border/80 shadow-hd-floating ring-1 ring-hd-border/5 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-hd-danger-background text-hd-danger flex items-center justify-center mx-auto border border-hd-danger/80 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <PageHeader title="Access Restricted" />
          <p className="text-hd-caption text-hd-danger font-semibold uppercase tracking-wider">
            Administrative Role Clearance Required
          </p>
          <p className="text-hd-body-small text-hd-text-secondary leading-relaxed pt-1">
            Your account ({user?.email || 'Logged in user'}) does not have the necessary
            administrative privileges to access this HealthDastaan console.
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-hd-surface-muted/80 border border-hd-border/70 text-hd-caption text-hd-text-secondary text-left">
          <p className="font-semibold text-hd-text-primary">Required Role:</p>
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
            leftIcon={<LogOut className="w-4 h-4 text-hd-danger" />}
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
