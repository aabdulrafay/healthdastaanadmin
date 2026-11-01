import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, useTheme } from '@/hooks/useTheme';
import { ThemeToggle } from '../ui/ThemeToggle';
import { DataLoader, TableDataLoader } from '../ui/DataLoader';
import { PageLoader } from '../ui/PageLoader';

function TestThemeConsumer() {
  const { resolvedTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="resolved-theme">{resolvedTheme}</span>
      <button onClick={toggleTheme}>Toggle</button>
    </div>
  );
}

describe('Theme Context & ThemeToggle Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to light theme and toggles theme on click', () => {
    render(
      <ThemeProvider>
        <TestThemeConsumer />
      </ThemeProvider>
    );

    const themeEl = screen.getByTestId('resolved-theme');
    expect(themeEl.textContent).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /Toggle/i }));
    expect(themeEl.textContent).toBe('dark');
  });

  it('renders ThemeToggle button with accessible title', () => {
    render(
      <ThemeProvider>
        <ThemeToggle showLabel />
      </ThemeProvider>
    );

    const btn = screen.getByRole('button', { name: /Switch to dark mode/i });
    expect(btn).toBeInTheDocument();
    expect(screen.getByText(/Dark Mode/i)).toBeInTheDocument();
  });
});

describe('Universal 2-Tier Loaders', () => {
  it('renders DataLoader with spinning icon and custom message', () => {
    render(<DataLoader message="Loading test data..." hint="Custom hint text" />);

    expect(screen.getByText('Loading test data...')).toBeInTheDocument();
    expect(screen.getByText('Custom hint text')).toBeInTheDocument();
  });

  it('renders TableDataLoader within a table structure', () => {
    render(
      <table>
        <tbody>
          <TableDataLoader colSpan={5} message="Loading table rows..." />
        </tbody>
      </table>
    );

    expect(screen.getByText('Loading table rows...')).toBeInTheDocument();
    const cell = screen.getByRole('cell');
    expect(cell).toHaveAttribute('colspan', '5');
  });

  it('renders full-page PageLoader without technical jargon', () => {
    render(
      <PageLoader
        title="Setting Up Your Workspace"
        subtitle="Please hold on a moment..."
        statusText="Secure & Private Connection"
      />
    );

    expect(screen.getByText('Setting Up Your Workspace')).toBeInTheDocument();
    expect(screen.getByText('Please hold on a moment...')).toBeInTheDocument();
    expect(screen.getByText('Secure & Private Connection')).toBeInTheDocument();
  });
});
