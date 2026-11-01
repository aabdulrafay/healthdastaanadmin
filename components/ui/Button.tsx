import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      ...props
    },
    ref
  ) => {
    // Apple-inspired smooth button base with micro-interaction affordance
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 ease-out focus:outline-none focus:ring-4 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const sizeStyles = {
      sm: 'text-xs px-3.5 py-1.5 h-8 gap-1.5 shadow-xs',
      md: 'text-sm px-4 py-2 h-10 gap-2 shadow-xs',
      lg: 'text-base px-6 py-2.5 h-12 gap-2.5 font-semibold shadow-sm',
    }[size];

    const variantStyles = {
      primary:
        'bg-gradient-to-b from-[#0B3C78] to-[#002654] hover:from-[#134B8E] hover:to-[#0B3C78] text-white shadow-sm hover:shadow-md hover:shadow-[#002654]/25 focus:ring-[#002654]/25 border border-white/10',
      secondary:
        'bg-white/90 backdrop-blur-sm text-[#006B5F] border border-[#00A896]/50 hover:bg-[#EDF4FF] hover:border-[#00A896] hover:text-[#004D40] focus:ring-[#00A896]/25 shadow-xs',
      outline:
        'bg-white/80 backdrop-blur-sm text-[#121D27] border border-slate-200 hover:bg-slate-50 hover:border-slate-300 focus:ring-slate-300 shadow-xs',
      ghost: 'text-[#0B3C78] hover:bg-slate-100/80 focus:ring-[#0B3C78]/20',
      danger:
        'bg-gradient-to-b from-[#D32F2F] to-[#BA1A1A] hover:from-[#E53935] hover:to-[#C62828] text-white shadow-sm hover:shadow-md hover:shadow-red-500/25 focus:ring-red-500/25 border border-white/10',
      success:
        'bg-gradient-to-b from-[#00A86B] to-[#00875A] hover:from-[#00B875] hover:to-[#009664] text-white shadow-sm hover:shadow-md hover:shadow-emerald-500/25 focus:ring-emerald-500/25 border border-white/10',
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, sizeStyles, variantStyles, className)}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
