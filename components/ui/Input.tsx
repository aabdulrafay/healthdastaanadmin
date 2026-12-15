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
          <div className="flex items-center gap-1 pl-0.5">
            <label
              htmlFor={inputId}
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
              'w-full min-h-hd-target px-3.5 text-hd-body-small text-hd-text-primary dark:text-hd-text-primary bg-hd-surface-muted/60 dark:bg-hd-surface hover:bg-hd-surface-muted/90 dark:hover:bg-hd-surface-muted focus:bg-hd-surface dark:focus:bg-hd-surface rounded-hd-field border border-hd-border dark:border-hd-border placeholder:text-hd-text-disabled dark:placeholder:text-hd-text-disabled shadow-xs transition-all duration-200 ease-out',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring focus:border-hd-secondary dark:focus:border-hd-secondary',
              'disabled:bg-hd-surface-muted/60 dark:disabled:bg-hd-surface/5 disabled:text-hd-text-disabled dark:disabled:text-hd-text-disabled disabled:cursor-not-allowed',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error &&
                'border-hd-danger bg-hd-danger-background/20 dark:bg-hd-danger-background/20 focus:border-hd-danger',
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
        {error && (
          <p
            id={inputId + '-description'}
            role="alert"
            className="text-hd-caption text-hd-danger dark:text-hd-danger font-medium pl-0.5"
          >
            {error}
          </p>
        )}
        {helperText && (
          <p
            id={error ? inputId + '-helper' : inputId + '-description'}
            className="text-hd-caption text-hd-text-secondary dark:text-hd-text-secondary pl-0.5"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
