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
            className="block text-xs font-semibold uppercase tracking-wider text-[#434750] pl-0.5"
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
              'w-full h-11 pl-3.5 pr-10 text-sm text-[#121D27] bg-slate-50/60 hover:bg-slate-50/90 focus:bg-white rounded-xl border border-slate-200 appearance-none shadow-xs transition-all duration-200 ease-out',
              'focus:outline-none focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/15',
              'disabled:bg-slate-100/60 disabled:text-slate-400 disabled:cursor-not-allowed',
              error &&
                'border-[#BA1A1A] bg-red-50/20 focus:border-[#BA1A1A] focus:ring-4 focus:ring-[#BA1A1A]/15',
              className
            )}
            {...props}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-focus-within:text-[#00A896] transition-colors duration-200">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error && <p className="text-xs text-[#BA1A1A] font-medium pl-0.5">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
