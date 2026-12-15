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
    const baseStyles =
      'inline-flex min-h-hd-target items-center justify-center rounded-hd-field transition-colors duration-[var(--hd-motion-fast)] ease-[var(--hd-ease-standard)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hd-focus-ring disabled:cursor-not-allowed disabled:opacity-60';
    const sizeStyles = {
      sm: 'min-h-hd-target px-hd-12 gap-hd-8 text-hd-label',
      md: 'min-h-hd-48 px-hd-16 gap-hd-8 text-hd-label',
      lg: 'min-h-hd-56 px-hd-24 gap-hd-12 text-hd-label',
    }[size];
    const variantStyles = {
      primary: 'bg-hd-primary text-hd-primary-foreground hover:bg-hd-primary/90',
      secondary: 'bg-hd-secondary text-hd-secondary-foreground hover:bg-hd-secondary/90',
      outline:
        'border border-hd-border bg-hd-surface text-hd-text-primary hover:bg-hd-surface-muted',
      ghost: 'text-hd-primary hover:bg-hd-surface-muted',
      danger:
        'bg-hd-destructive-fill text-hd-destructive-foreground hover:bg-hd-destructive-fill/90',
      success: 'bg-hd-success-background text-hd-success hover:bg-hd-success-background/80',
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
