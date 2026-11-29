import React from 'react';

/**
 * Official Lavender Healthcare Loading Spinner Component
 * Supports sizes: 'sm' | 'md' | 'lg'
 * Supports colors: 'violet' | 'plum' | 'white' | 'lavender' (with backward-compatible aliases)
 */
export const LoadingSpinner = function LoadingSpinner({
  size = 'md',
  color = 'violet',
  label = 'Loading...',
  className = '',
}) {
  const sizeStyles = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-9 h-9 border-3',
  };

  const colorStyles = {
    violet: 'border-border-standard border-t-primary-violet text-primary-violet',
    plum: 'border-border-standard border-t-deep-plum text-deep-plum',
    forest: 'border-border-standard border-t-primary-violet text-primary-violet',
    sage: 'border-border-standard border-t-primary-violet text-primary-violet',
    white: 'border-white/30 border-t-white text-white',
    lavender: 'border-border-subtle border-t-lavender-accent text-primary-violet',
    sand: 'border-border-subtle border-t-lavender-accent text-primary-violet',
  };

  return (
    <div
      className={`inline-flex items-center justify-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <div
        className={`
          rounded-full animate-spin motion-reduce:animate-none
          ${sizeStyles[size] || sizeStyles.md}
          ${colorStyles[color] || colorStyles.violet}
        `.trim()}
      />
      {label && <span className="sr-only">{label}</span>}
    </div>
  );
};
