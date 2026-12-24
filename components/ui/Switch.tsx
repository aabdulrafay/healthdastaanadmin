import React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  id?: string;
  'aria-label'?: string;
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  id,
  'aria-label': ariaLabel,
}: SwitchProps) {
  const switchId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex items-center justify-between gap-3 select-none">
      {(label || description) && (
        <div className="flex-1">
          {label && (
            <label
              htmlFor={switchId}
              className={cn(
                'text-hd-body-small font-semibold text-hd-text-primary dark:text-hd-text-primary cursor-pointer block tracking-tight',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {label}
            </label>
          )}
          {description && (
            <p className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      )}
      <button
        type="button"
        role="switch"
        id={switchId}
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className="inline-flex shrink-0 items-center justify-center disabled:opacity-40"
      >
        <span
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring',
            checked
              ? 'bg-gradient-to-r from-hd-secondary to-hd-success shadow-xs'
              : 'bg-hd-surface-muted dark:bg-hd-text-primary/10 hover:bg-hd-surface-muted/80 dark:hover:bg-hd-surface/20',
            disabled && 'cursor-not-allowed'
          )}
        >
          <span
            className={cn(
              'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-hd-surface dark:bg-hd-text-primary shadow-sm ring-0 transition-transform duration-200 ease-out',
              checked ? 'translate-x-5' : 'translate-x-0'
            )}
          />
        </span>
      </button>
    </div>
  );
}
