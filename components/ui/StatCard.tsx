import React, { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  accent?: 'emerald' | 'cyan' | 'blue' | 'red' | 'amber';
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  onClick?: () => void;
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'cyan',
  trend,
  onClick,
  className,
}: StatCardProps) {
  const accentBarColor = {
    emerald: 'bg-[#00875A]',
    cyan: 'bg-[#00A896]',
    blue: 'bg-[#0B3C78]',
    red: 'bg-[#BA1A1A]',
    amber: 'bg-[#B45309]',
  }[accent];

  const iconBgColor = {
    emerald: 'bg-[#00875A]/10 text-[#00875A] border border-[#00875A]/20',
    cyan: 'bg-[#00A896]/15 text-[#006B5F] border border-[#00A896]/25',
    blue: 'bg-[#002654]/10 text-[#002654] border border-[#002654]/15',
    red: 'bg-[#BA1A1A]/10 text-[#BA1A1A] border border-[#BA1A1A]/20',
    amber: 'bg-amber-500/10 text-amber-600 border border-amber-500/20',
  }[accent];

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative bg-white/90 dark:bg-[#111C2A]/90 backdrop-blur-sm rounded-2xl p-5 border border-slate-200/80 dark:border-[#1E3046] shadow-[0_2px_12px_-2px_rgba(0,38,84,0.04)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.3)] overflow-hidden transition-all duration-300 ease-out',
        onClick &&
          'cursor-pointer hover:shadow-[0_12px_28px_-6px_rgba(0,38,84,0.12)] dark:hover:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.5)] hover:-translate-y-1 hover:border-slate-300 dark:hover:border-[rgba(0,168,150,0.35)]',
        className
      )}
    >
      {/* Sleek Left Vertical Accent Pill */}
      <div
        className={cn(
          'absolute left-0 top-3 bottom-3 w-1.5 rounded-r-full transition-all duration-300 group-hover:top-2 group-hover:bottom-2',
          accentBarColor
        )}
      />

      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#434750] dark:text-[#CBD5E1]">
            {title}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#002654] dark:text-[#F1F5F9] tracking-tight">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#737781] dark:text-[#8DA8DE] mt-0.5">{subtitle}</p>
          )}
        </div>

        {icon && (
          <div
            className={cn(
              'p-2.5 rounded-2xl shrink-0 flex items-center justify-center shadow-xs transition-transform duration-300 group-hover:scale-105',
              iconBgColor
            )}
          >
            {icon}
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-3.5 pt-3 border-t border-slate-100/80 dark:border-[#1E3046] flex items-center gap-1.5 text-xs pl-2">
          {trend.isPositive ? (
            <TrendingUp className="w-3.5 h-3.5 text-[#00875A] dark:text-[#10B981]" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-[#BA1A1A] dark:text-[#FF6B6B]" />
          )}
          <span
            className={cn(
              'font-semibold',
              trend.isPositive
                ? 'text-[#00875A] dark:text-[#10B981]'
                : 'text-[#BA1A1A] dark:text-[#FF6B6B]'
            )}
          >
            {trend.value}
          </span>
          {trend.label && <span className="text-[#737781] dark:text-[#8DA8DE]">{trend.label}</span>}
        </div>
      )}
    </div>
  );
}
