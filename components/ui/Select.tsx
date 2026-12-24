import React, { useId, SelectHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, helperText, options, disabled, id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <div className="flex items-center gap-1 pl-0.5">
            <label
              htmlFor={selectId}
              className="block text-hd-label font-semibold text-hd-text-secondary dark:text-hd-text-secondary"
            >
              {label}
            </label>
            {props.required && (
              <span aria-hidden="true" className="text-hd-danger text-hd-label font-semibold">
                *
              </span>
            )}
          </div>
        )}
        <div className="relative group">
          <select
            id={selectId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helperText ? selectId + '-description' : undefined}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full min-h-hd-target pl-3.5 pr-10 text-hd-body-small text-hd-text-primary dark:text-hd-text-primary bg-hd-surface-muted/60 dark:bg-hd-surface hover:bg-hd-surface-muted/90 dark:hover:bg-hd-surface-muted focus:bg-hd-surface dark:focus:bg-hd-surface rounded-hd-field border border-hd-border dark:border-hd-border appearance-none shadow-xs transition-all duration-200 ease-out',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring focus:border-hd-secondary dark:focus:border-hd-secondary',
              'disabled:bg-hd-surface-muted/60 dark:disabled:bg-hd-surface/5 disabled:text-hd-text-secondary dark:disabled:text-hd-text-secondary disabled:cursor-not-allowed',
              error &&
                'border-hd-danger bg-hd-danger-background/20 dark:bg-hd-danger-background/20 focus:border-hd-danger focus:ring-4 focus:ring-hd-danger/15',
              className
            )}
            {...props}
          >
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                className="bg-hd-surface dark:bg-hd-surface text-hd-text-primary dark:text-hd-text-primary"
              >
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-hd-text-secondary dark:text-hd-text-secondary group-focus-within:text-hd-secondary dark:group-focus-within:text-hd-secondary transition-colors duration-200">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {(error || helperText) && (
          <p
            id={selectId + '-description'}
            className={cn(
              'text-hd-caption font-medium pl-0.5',
              error ? 'text-hd-danger' : 'text-hd-text-secondary'
            )}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
