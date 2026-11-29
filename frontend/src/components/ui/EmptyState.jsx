import React from 'react';

/**
 * Official Lavender Healthcare Empty State Component
 * Reassuring placeholder when no items or records exist.
 */
export const EmptyState = function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`
        flex flex-col items-center justify-center text-center
        p-8 sm:p-12 bg-soft-lavender/60 rounded-3xl border border-dashed border-border-standard
        ${className}
      `.trim()}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-pale-lilac flex items-center justify-center text-deep-plum mb-4">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}

      {title && (
        <h3 className="font-serif text-lg sm:text-xl font-bold text-deep-plum mb-1.5">
          {title}
        </h3>
      )}

      {description && (
        <p className="font-sans text-sm text-secondary-text max-w-sm mb-6 leading-relaxed">
          {description}
        </p>
      )}

      {action && <div>{action}</div>}
    </div>
  );
};
