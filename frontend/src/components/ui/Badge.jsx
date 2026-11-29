import React from 'react';

/**
 * Official Lavender Healthcare Badge & Status Pill Component
 * Supports variants: 'default' | 'lavender' | 'violet' | 'plum' | 'emergency' | 'warning' | 'success' | 'info' (with 'sage'/'forest' aliases)
 * Optional status dot or icon.
 */
export const Badge = function Badge({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  icon: Icon,
  className = '',
  ...props
}) {
  const variantStyles = {
    default: 'bg-pale-lilac text-deep-plum border-transparent',
    lavender: 'bg-pale-lilac text-deep-plum border-transparent',
    violet: 'bg-primary-violet text-white border-transparent',
    plum: 'bg-deep-plum text-white border-transparent',
    sage: 'bg-pale-lilac text-deep-plum border-transparent',
    forest: 'bg-deep-plum text-white border-transparent',
    emergency: 'bg-emergency-bg text-emergency border-transparent',
    warning: 'bg-warning-bg text-warning border-transparent',
    success: 'bg-success-bg text-success border-transparent',
    info: 'bg-info-bg text-info border-transparent',
  };

  const dotColors = {
    default: 'bg-deep-plum',
    lavender: 'bg-deep-plum',
    violet: 'bg-white',
    plum: 'bg-white',
    sage: 'bg-deep-plum',
    forest: 'bg-white',
    emergency: 'bg-emergency',
    warning: 'bg-warning',
    success: 'bg-success',
    info: 'bg-info',
  };

  const sizeStyles = {
    sm: 'text-[11px] py-0.5 px-2 gap-1.5',
    md: 'text-xs py-1 px-2.5 gap-1.5',
  };

  return (
    <span
      className={`
        inline-flex items-center font-sans font-semibold rounded-full border
        tracking-wide leading-none select-none
        ${variantStyles[variant] || variantStyles.default}
        ${sizeStyles[size] || sizeStyles.md}
        ${className}
      `.trim()}
      {...props}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            dotColors[variant] || 'bg-deep-plum'
          }`}
          aria-hidden="true"
        />
      )}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
};
