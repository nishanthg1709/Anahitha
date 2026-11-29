import React from 'react';
import { Button } from './Button';

/**
 * Official Lavender Healthcare Error State Component
 * Compassionate, clear error display with retry capability.
 */
export const ErrorState = function ErrorState({
  title = 'Unable to Load Information',
  message = 'We encountered an unexpected issue while retrieving your health details. Please try again.',
  onRetry,
  retryLabel = 'Try Again',
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`
        flex flex-col items-center justify-center text-center
        p-8 sm:p-10 bg-error-bg/70 rounded-3xl border border-error/20
        text-main-text
        ${className}
      `.trim()}
    >
      <div className="w-12 h-12 rounded-2xl bg-warm-white border border-error/20 flex items-center justify-center text-error mb-4 shadow-xs">
        <svg
          className="w-6 h-6 fill-none stroke-current"
          viewBox="0 0 24 24"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>

      <h3 className="font-serif text-lg sm:text-xl font-bold text-deep-plum mb-1.5">
        {title}
      </h3>

      <p className="font-sans text-sm text-secondary-text max-w-sm mb-6 leading-relaxed">
        {message}
      </p>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="border-error/30 hover:border-error text-deep-plum"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
};
