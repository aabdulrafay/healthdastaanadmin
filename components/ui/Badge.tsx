import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | 'active'
    | 'suspended'
    | 'blocked'
    | 'verified'
    | 'pending'
    | 'rejected'
    | 'unverified'
    | 'role'
    | 'emerald'
    | 'cyan'
    | 'blue'
    | 'amber'
    | 'red'
    | 'neutral';
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
}: BadgeProps) {
  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 gap-1 font-medium',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-semibold',
  }[size];

  const variantStyles: Record<string, { container: string; dot: string }> = {
    active: {
      container:
        'bg-[#00875A]/10 dark:bg-[rgba(16,185,129,0.16)] text-[#00875A] dark:text-[#10B981] border border-[#00875A]/25 dark:border-[rgba(16,185,129,0.3)]',
      dot: 'bg-[#00875A] dark:bg-[#10B981]',
    },
    verified: {
      container:
        'bg-[#00875A]/10 dark:bg-[rgba(16,185,129,0.16)] text-[#00875A] dark:text-[#10B981] border border-[#00875A]/25 dark:border-[rgba(16,185,129,0.3)]',
      dot: 'bg-[#00875A] dark:bg-[#10B981]',
    },
    pending: {
      container:
        'bg-[#00A896]/15 dark:bg-[rgba(14,210,176,0.15)] text-[#006B5F] dark:text-[#0ED2B0] border border-[#00A896]/30 dark:border-[rgba(14,210,176,0.25)]',
      dot: 'bg-[#00A896] dark:bg-[#0ED2B0] animate-pulse',
    },
    unverified: {
      container:
        'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10',
      dot: 'bg-slate-400 dark:bg-slate-500',
    },
    suspended: {
      container:
        'bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 dark:border-amber-500/30',
      dot: 'bg-amber-500 dark:bg-amber-400',
    },
    blocked: {
      container:
        'bg-[#BA1A1A]/10 dark:bg-[rgba(255,90,95,0.18)] text-[#BA1A1A] dark:text-[#FF6B6B] border border-[#BA1A1A]/25 dark:border-[rgba(255,107,107,0.3)]',
      dot: 'bg-[#BA1A1A] dark:bg-[#FF6B6B]',
    },
    rejected: {
      container:
        'bg-[#BA1A1A]/10 dark:bg-[rgba(255,90,95,0.18)] text-[#BA1A1A] dark:text-[#FF6B6B] border border-[#BA1A1A]/25 dark:border-[rgba(255,107,107,0.3)]',
      dot: 'bg-[#BA1A1A] dark:bg-[#FF6B6B]',
    },
    role: {
      container:
        'bg-[#002654]/10 dark:bg-[#0B3C78]/30 text-[#002654] dark:text-[#ABC7FE] border border-[#002654]/20 dark:border-[#0B3C78]/50 font-semibold',
      dot: 'bg-[#002654] dark:bg-[#ABC7FE]',
    },
    emerald: {
      container:
        'bg-[#00875A]/10 dark:bg-[rgba(16,185,129,0.16)] text-[#00875A] dark:text-[#10B981] border border-[#00875A]/25 dark:border-[rgba(16,185,129,0.3)]',
      dot: 'bg-[#00875A] dark:bg-[#10B981]',
    },
    cyan: {
      container:
        'bg-[#00A896]/15 dark:bg-[rgba(14,210,176,0.15)] text-[#008375] dark:text-[#0ED2B0] border border-[#00A896]/30 dark:border-[rgba(14,210,176,0.25)]',
      dot: 'bg-[#00A896] dark:bg-[#0ED2B0]',
    },
    blue: {
      container:
        'bg-[#002654]/10 dark:bg-[#0B3C78]/30 text-[#0B3C78] dark:text-[#ABC7FE] border border-[#002654]/20 dark:border-[#0B3C78]/50',
      dot: 'bg-[#0B3C78] dark:bg-[#ABC7FE]',
    },
    amber: {
      container:
        'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30',
      dot: 'bg-amber-500 dark:bg-amber-400',
    },
    red: {
      container:
        'bg-red-50 dark:bg-[rgba(255,90,95,0.18)] text-red-700 dark:text-[#FF6B6B] border border-red-200 dark:border-[rgba(255,107,107,0.3)]',
      dot: 'bg-red-500 dark:bg-[#FF6B6B]',
    },
    neutral: {
      container:
        'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10',
      dot: 'bg-slate-400 dark:bg-slate-500',
    },
  };

  const style = variantStyles[variant] || variantStyles.neutral;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full leading-none tracking-wide select-none',
        sizeStyles,
        style.container,
        className
      )}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', style.dot)} />}
      <span>{children}</span>
    </span>
  );
}
