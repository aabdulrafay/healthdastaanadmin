import { usePathname } from 'next/navigation';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Header } from '../layout/Header';
import { Sidebar } from '../layout/Sidebar';
import { ThemeProvider } from '@/hooks/useTheme';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/'),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'adm_1',
      name: 'Dr. Sarah Khan',
      email: 'sarah.khan@healthdastaan.com',
      role: 'super_admin',
    },
    isAuthenticated: true,
    isLoading: false,
    isSuperAdmin: true,
    logout: vi.fn(),
  }),
}));

describe('Header & Collapsible Sidebar (Apple-grade ERP)', () => {
  it.each([
    ['/identity', 'Identity & Merges'],
    ['/security', 'Account Security'],
  ])('names %s in the header', (path, title) => {
    vi.mocked(usePathname).mockReturnValueOnce(path);
    render(
      <ThemeProvider>
        <Header onToggleSidebar={vi.fn()} />
      </ThemeProvider>
    );
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  });
  it('Header does not render technical badges like Backend v1 or PROD', () => {
    render(
      <ThemeProvider>
        <Header onToggleSidebar={vi.fn()} isSidebarOpen={true} />
      </ThemeProvider>
    );

    expect(screen.queryByText(/Backend v1/i)).not.toBeInTheDocument();
    expect(screen.queryByText('PROD')).not.toBeInTheDocument();
    expect(screen.getByText('Clinical Command Dashboard')).toBeInTheDocument();
  });

  it('Header provides sidebar toggle button that invokes onToggleSidebar', () => {
    const onToggleSidebar = vi.fn();
    render(
      <ThemeProvider>
        <Header onToggleSidebar={onToggleSidebar} isSidebarOpen={true} />
      </ThemeProvider>
    );

    const toggleBtn = screen.getByRole('button', { name: /Collapse navigation sidebar/i });
    expect(toggleBtn).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it('Sidebar renders branding and close trigger', () => {
    const onClose = vi.fn();
    render(
      <ThemeProvider>
        <Sidebar
          isOpen={true}
          onClose={onClose}
          pendingVerificationsCount={3}
          pendingOrganizationsCount={1}
        />
      </ThemeProvider>
    );

    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByText('Governance Modules')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /Close navigation sidebar/i });
    expect(closeBtn).toBeInTheDocument();
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
