import React, { SelectHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, disabled, id, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold uppercase tracking-wider text-[#434750] dark:text-[#CBD5E1] pl-0.5"
          >
            {label}
          </label>
        )}
        <div className="relative group">
          <select
            id={selectId}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full h-11 pl-3.5 pr-10 text-sm text-[#121D27] dark:text-[#F1F5F9] bg-slate-50/60 dark:bg-[#111C2A] hover:bg-slate-50/90 dark:hover:bg-[#162436] focus:bg-white dark:focus:bg-[#111C2A] rounded-xl border border-slate-200 dark:border-[#1E3046] appearance-none shadow-xs transition-all duration-200 ease-out',
              'focus:outline-none focus:border-[#00A896] dark:focus:border-[#00B4D8] focus:ring-4 focus:ring-[#00A896]/15 dark:focus:ring-[#00B4D8]/20',
              'disabled:bg-slate-100/60 dark:disabled:bg-white/5 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-not-allowed',
              error &&
                'border-[#BA1A1A] bg-red-50/20 dark:bg-red-950/20 focus:border-[#BA1A1A] focus:ring-4 focus:ring-[#BA1A1A]/15',
              className
            )}
            {...props}
          >
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                className="bg-white dark:bg-[#111C2A] text-[#121D27] dark:text-[#F1F5F9]"
              >
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-500 group-focus-within:text-[#00A896] dark:group-focus-within:text-[#0ED2B0] transition-colors duration-200">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error && (
          <p className="text-xs text-[#BA1A1A] dark:text-[#FF6B6B] font-medium pl-0.5">{error}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
