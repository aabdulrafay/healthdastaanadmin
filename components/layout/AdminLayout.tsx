'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { PageLoader } from '@/components/ui/PageLoader';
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
    if (!isLoading && !isAuthenticated) {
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
    <div className="min-h-screen bg-[#F7F9FF] dark:bg-[#0B131E] flex transition-colors duration-200">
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
              <div className="max-w-md w-full bg-white dark:bg-[#111C2A] rounded-2xl p-8 border border-slate-200 dark:border-[#1E3046] shadow-xl text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto font-bold text-lg">
                  !
                </div>
                <h2 className="text-xl font-bold text-[#002654] dark:text-[#F1F5F9]">
                  Access Denied
                </h2>
                <p className="text-sm text-slate-600 dark:text-[#94A3B8]">
                  You do not have permission to access the module at{' '}
                  <code className="text-xs bg-slate-100 dark:bg-[#162436] px-2 py-0.5 rounded font-mono text-[#002654] dark:text-[#ABC7FE]">
                    {pathname}
                  </code>
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Modern Apple-grade Minimal ERP Footer */}
        <footer className="px-6 sm:px-8 py-3.5 border-t border-slate-200/60 dark:border-[#1E3046]/70 bg-white/40 dark:bg-[#070D18]/40 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-[#737781] dark:text-[#8DA8DE] transition-colors">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00875A] dark:bg-[#10B981] shadow-[0_0_8px_#10B981]" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              HealthDastaan Administration Portal
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} HealthDastaan Inc. All rights reserved.
          </div>
        </footer>
      </div>
    </div>
  );
}
