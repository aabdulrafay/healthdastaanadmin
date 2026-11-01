import React, { InputHTMLAttributes, forwardRef } from 'react';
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
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-[#434750] pl-0.5"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center group">
          {leftIcon && (
            <div className="absolute left-3.5 pointer-events-none text-slate-400 group-focus-within:text-[#00A896] transition-colors duration-200">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            type={type}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full h-11 px-3.5 text-sm text-[#121D27] bg-slate-50/60 hover:bg-slate-50/90 focus:bg-white rounded-xl border border-slate-200 placeholder:text-slate-400 shadow-xs transition-all duration-200 ease-out',
              'focus:outline-none focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/15',
              'disabled:bg-slate-100/60 disabled:text-slate-400 disabled:cursor-not-allowed',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error &&
                'border-[#BA1A1A] bg-red-50/20 focus:border-[#BA1A1A] focus:ring-4 focus:ring-[#BA1A1A]/15',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 pointer-events-none text-slate-400 group-focus-within:text-[#00A896] transition-colors duration-200">
              {rightIcon}
            </div>
          )}
        </div>
        {error ? (
          <p className="text-xs text-[#BA1A1A] font-medium pl-0.5">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-[#737781] pl-0.5">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
