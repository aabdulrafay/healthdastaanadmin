import React, { useId, InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = 'text',
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      disabled,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-hd-caption font-semibold uppercase tracking-wider text-hd-text-secondary dark:text-hd-text-secondary pl-0.5"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center group">
          {leftIcon && (
            <div className="absolute left-3.5 pointer-events-none text-hd-text-secondary dark:text-hd-text-secondary group-focus-within:text-hd-secondary dark:group-focus-within:text-hd-secondary transition-colors duration-200">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helperText ? inputId + '-description' : undefined}
            type={type}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full min-h-hd-target px-3.5 text-hd-body-small text-hd-text-primary dark:text-hd-text-primary bg-hd-surface-muted/60 dark:bg-hd-surface hover:bg-hd-surface-muted/90 dark:hover:bg-hd-surface-muted focus:bg-hd-surface dark:focus:bg-hd-surface rounded-xl border border-hd-border dark:border-hd-border placeholder:text-hd-text-secondary dark:placeholder:text-hd-text-secondary shadow-xs transition-all duration-200 ease-out',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring focus:border-hd-secondary dark:focus:border-hd-secondary',
              'disabled:bg-hd-surface-muted/60 dark:disabled:bg-hd-surface/5 disabled:text-hd-text-secondary dark:disabled:text-hd-text-secondary disabled:cursor-not-allowed',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error &&
                'border-hd-danger bg-hd-danger-background/20 dark:bg-hd-danger-background/20 focus:border-hd-danger focus:ring-4 focus:ring-hd-danger/15',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 pointer-events-none text-hd-text-secondary dark:text-hd-text-secondary group-focus-within:text-hd-secondary dark:group-focus-within:text-hd-secondary transition-colors duration-200">
              {rightIcon}
            </div>
          )}
        </div>
        {error ? (
          <p
            id={inputId + '-description'}
            className="text-hd-caption text-hd-danger dark:text-hd-danger font-medium pl-0.5"
          >
            {error}
          </p>
        ) : helperText ? (
          <p
            id={inputId + '-description'}
            className="text-hd-caption text-hd-text-secondary dark:text-hd-info pl-0.5"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
