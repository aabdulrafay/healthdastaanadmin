'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { IdleSessionModal } from './IdleSessionModal';
import { PageLoader } from '@/components/ui/PageLoader';
import { isAdminSessionExpiredLocked } from '@/services/apiClient';
import { cn } from '@/lib/utils';

interface AdminLayoutProps {
  children: React.ReactNode;
  pendingVerificationsCount?: number;
  pendingOrganizationsCount?: number;
}

export function AdminLayout({
  children,
  pendingVerificationsCount,
  pendingOrganizationsCount,
}: AdminLayoutProps) {
  const { user, isAuthenticated, isLoading, canAccessRoute } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('hd_sidebar_open');
      if (saved !== null) {
        setSidebarOpen(saved === 'true');
      } else if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    } catch {
      // ignore SSR or restricted localStorage
    }
  }, []);

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hd_sidebar_open', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isAdminSessionExpiredLocked()) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  // Check if current route is allowed for this role
  const isAllowed = canAccessRoute(pathname);

  return (
    <div className="min-h-screen bg-hd-background dark:bg-hd-background flex transition-colors duration-200">
      <IdleSessionModal />
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingVerificationsCount={pendingVerificationsCount}
        pendingOrganizationsCount={pendingOrganizationsCount}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ease-in-out',
          sidebarOpen ? 'lg:pl-72' : 'lg:pl-0'
        )}
      >
        <Header onToggleSidebar={handleToggleSidebar} isSidebarOpen={sidebarOpen} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {isAllowed ? (
            children
          ) : (
            <div className="min-h-[450px] flex items-center justify-center">
              <div className="max-w-md w-full bg-hd-surface dark:bg-hd-surface rounded-2xl p-8 border border-hd-border dark:border-hd-border shadow-xl text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-hd-danger-background dark:bg-hd-danger-background/40 text-hd-danger dark:text-hd-danger flex items-center justify-center mx-auto font-bold text-hd-h3">
                  !
                </div>
                <h2 className="text-hd-h3 font-bold text-hd-primary dark:text-hd-text-primary">
                  Access Denied
                </h2>
                <p className="text-hd-body-small text-hd-text-secondary dark:text-hd-text-secondary">
                  You do not have permission to access the module at{' '}
                  <code className="text-hd-caption bg-hd-surface-muted dark:bg-hd-surface-muted px-2 py-0.5 rounded font-mono text-hd-primary dark:text-hd-info">
                    {pathname}
                  </code>
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Modern Apple-grade Minimal ERP Footer */}
        <footer className="px-6 sm:px-8 py-3.5 border-t border-hd-border/60 dark:border-hd-border/70 bg-hd-surface/40 dark:bg-hd-surface-muted/40 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-2.5 text-hd-caption text-hd-text-secondary dark:text-hd-info transition-colors">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-hd-success dark:bg-hd-success shadow-hd-floating" />
            <span className="font-semibold text-hd-text-secondary dark:text-hd-text-secondary">
              HealthDastaan Administration Portal
            </span>
          </div>
          <div className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary">
            © {new Date().getFullYear()} HealthDastaan Inc. All rights reserved.
          </div>
        </footer>
      </div>
    </div>
  );
}
