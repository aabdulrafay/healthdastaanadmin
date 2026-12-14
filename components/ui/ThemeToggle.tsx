'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className = '', showLabel = false }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`min-h-hd-target min-w-hd-target relative inline-flex items-center justify-center gap-2 p-2 rounded-xl text-hd-text-secondary dark:text-hd-text-secondary hover:text-hd-primary dark:hover:text-hd-primary-foreground hover:bg-hd-surface-muted/80 dark:hover:bg-hd-surface/10 active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring ${className}`}
    >
      <div className="relative w-4 h-4 flex items-center justify-center">
        {isDark ? (
          <Sun className="w-4 h-4 text-hd-warning rotate-0 scale-100 transition-all duration-300 hover:rotate-45" />
        ) : (
          <Moon className="w-4 h-4 text-hd-primary rotate-0 scale-100 transition-all duration-300 hover:-rotate-12" />
        )}
      </div>
      {showLabel && (
        <span className="text-hd-caption font-semibold capitalize select-none">
          {isDark ? 'Light' : 'Dark'} Mode
        </span>
      )}
    </button>
  );
}
