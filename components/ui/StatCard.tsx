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
    emerald: 'bg-hd-success',
    cyan: 'bg-hd-secondary',
    blue: 'bg-hd-info',
    red: 'bg-hd-danger',
    amber: 'bg-hd-warning',
  }[accent];

  const iconBgColor = {
    emerald: 'bg-hd-success/10 text-hd-success border border-hd-success/20',
    cyan: 'bg-hd-secondary/15 text-hd-secondary border border-hd-secondary/25',
    blue: 'bg-hd-primary/10 text-hd-primary border border-hd-primary/15',
    red: 'bg-hd-danger/10 text-hd-danger border border-hd-danger/20',
    amber: 'bg-hd-warning/10 text-hd-warning border border-hd-warning/20',
  }[accent];

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-hd-xlarge border border-hd-border bg-hd-surface p-hd-20 shadow-hd-raised',
        onClick && 'cursor-pointer hover:bg-hd-surface-muted hover:shadow-hd-floating',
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
          <p className="text-hd-caption font-semibold uppercase tracking-wider text-hd-text-secondary dark:text-hd-text-secondary">
            {title}
          </p>
          <p className="text-hd-h2 sm:text-hd-h1 font-extrabold text-hd-primary dark:text-hd-text-primary tracking-tight">
            {value}
          </p>
          {subtitle && (
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5">
              {subtitle}
            </p>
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
        <div className="mt-3.5 pt-3 border-t border-hd-border/80 dark:border-hd-border flex items-center gap-1.5 text-hd-caption pl-2">
          {trend.isPositive ? (
            <TrendingUp className="w-3.5 h-3.5 text-hd-success dark:text-hd-success" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-hd-danger dark:text-hd-danger" />
          )}
          <span
            className={cn(
              'font-semibold',
              trend.isPositive
                ? 'text-hd-success dark:text-hd-success'
                : 'text-hd-danger dark:text-hd-danger'
            )}
          >
            {trend.value}
          </span>
          {trend.label && (
            <span className="text-hd-text-secondary dark:text-hd-text-secondary">
              {trend.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
