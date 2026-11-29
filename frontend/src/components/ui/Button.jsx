import React from 'react';

/**
 * Official Lavender Healthcare Button Component
 * Supports variants: 'primary' | 'secondary' | 'plum' | 'emergency' | 'ghost' | 'outline' (with 'sage' backward-compatible alias)
 * Supports sizes: 'sm' | 'md' | 'lg'
 */
export const Button = React.forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    disabled = false,
    loading = false,
    leadingIcon: LeadingIcon,
    trailingIcon: TrailingIcon,
    type = 'button',
    onClick,
    ...props
  },
  ref
) {
  // Variant styles mapped to official lavender palette
  const variantStyles = {
    primary:
      'bg-primary-violet text-white hover:bg-[#7654B3] shadow-xs hover:shadow-sm focus-visible:outline-primary-violet',
    secondary:
      'bg-pale-lilac text-deep-plum border border-border-strong hover:bg-[#DDD2EE] focus-visible:outline-primary-violet',
    plum:
      'bg-deep-plum text-white hover:bg-[#2D2240] shadow-xs hover:shadow-sm focus-visible:outline-primary-violet',
    sage:
      'bg-primary-violet text-white hover:bg-[#7654B3] shadow-xs hover:shadow-sm focus-visible:outline-primary-violet',
    emergency:
      'bg-emergency text-white font-bold hover:bg-[#BF2032] shadow-xs hover:shadow-md focus-visible:outline-emergency',
    ghost:
      'bg-transparent text-deep-plum hover:bg-pale-lilac focus-visible:outline-primary-violet',
    outline:
      'bg-transparent text-deep-plum border border-border-standard hover:bg-soft-lavender hover:border-border-strong focus-visible:outline-primary-violet',
  };

  // Size scales
  const sizeStyles = {
    sm: 'text-xs py-1.5 px-3 rounded-full gap-1.5 min-h-[32px]',
    md: 'text-sm py-2 px-4 rounded-full gap-2 min-h-[40px]',
    lg: 'text-base py-2.5 px-6 rounded-full gap-2.5 min-h-[48px]',
  };

  const isInteractiveDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isInteractiveDisabled}
      aria-disabled={isInteractiveDisabled}
      aria-busy={loading}
      onClick={onClick}
      className={`
        inline-flex items-center justify-center font-sans font-semibold
        transition-all duration-150 ease-warm select-none
        focus-visible:outline-2 focus-visible:outline-offset-2
        active:scale-[0.985] active:translate-y-[0.5px]
        disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
        ${variantStyles[variant] || variantStyles.primary}
        ${sizeStyles[size] || sizeStyles.md}
        ${className}
      `.trim()}
      {...props}
    >
      {loading ? (
        <span
          className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin motion-reduce:animate-none"
          role="status"
          aria-label="Loading"
        />
      ) : (
        <>
          {LeadingIcon && (
            <LeadingIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{children}</span>
          {TrailingIcon && (
            <TrailingIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </>
      )}
    </button>
  );
});

Button.displayName = 'Button';
