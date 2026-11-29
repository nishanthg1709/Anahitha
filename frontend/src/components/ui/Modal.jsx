import React, { useEffect, useRef } from 'react';

/**
 * Official Lavender Healthcare Modal Component
 * Accessible dialog with plum backdrop blur, keyboard dismiss (Esc), and focus management.
 */
export const Modal = function Modal({
  isOpen = false,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className = '',
}) {
  const modalRef = useRef(null);
  const titleId = React.useId();
  const descId = React.useId();

  // Escape key listener & Body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeStyles = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
    >
      {/* Backdrop with subtle plum tint */}
      <div
        className="fixed inset-0 bg-deep-plum/50 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Surface Card */}
      <div
        ref={modalRef}
        className={`
          relative w-full bg-warm-white rounded-3xl border border-border-standard
          shadow-xl p-6 sm:p-8 z-10 my-8 text-main-text
          transition-all duration-200 ease-warm
          ${sizeStyles[size] || sizeStyles.md}
          ${className}
        `.trim()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-subtle">
          <div className="space-y-1">
            {title && (
              <h2
                id={titleId}
                className="font-serif text-xl sm:text-2xl font-bold text-deep-plum"
              >
                {title}
              </h2>
            )}
            {description && (
              <p id={descId} className="text-sm font-sans text-secondary-text">
                {description}
              </p>
            )}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-secondary-text hover:text-main-text hover:bg-pale-lilac transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary-violet"
              aria-label="Close dialog"
            >
              <svg
                className="w-5 h-5 fill-none stroke-current"
                viewBox="0 0 24 24"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="py-4 text-sm sm:text-base font-sans text-main-text">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="pt-4 border-t border-border-subtle flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
