'use client';

import React, { useEffect, useId, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl';
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'lg',
  className,
}: ModalProps) {
  const titleId = useId();
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '4xl': 'max-w-4xl',
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Apple-style Frosted Glass Backdrop */}
      <div
        className="fixed inset-0 bg-hd-surface-muted/50 dark:bg-hd-surface-muted/75 backdrop-blur-md dark:backdrop-blur-xl transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating Elevated Modal Surface */}
      <div
        className={cn(
          'relative w-full bg-hd-surface/95 dark:bg-hd-surface-muted backdrop-blur-xl rounded-2xl shadow-hd-overlay border border-hd-border/60 dark:border-hd-border ring-1 ring-hd-border/5 dark:ring-hd-focus-ring/10 overflow-hidden z-10 flex flex-col max-h-[90vh] transition-all duration-300 ease-out',
          maxWidthStyles,
          className
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-hd-border dark:border-hd-border bg-hd-background/70 dark:bg-hd-surface backdrop-blur-sm">
          <div>
            <h3
              id={titleId}
              className="text-hd-h3 font-bold text-hd-primary dark:text-hd-text-primary tracking-tight"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5 font-medium">
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-hd-text-secondary dark:text-hd-text-secondary hover:text-hd-text-secondary dark:hover:text-hd-primary-foreground p-1.5 rounded-xl hover:bg-hd-surface-muted dark:hover:bg-hd-surface/10 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 text-hd-text-primary dark:text-hd-text-primary">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 bg-hd-surface-muted/80 dark:bg-hd-surface backdrop-blur-sm border-t border-hd-border dark:border-hd-border flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
