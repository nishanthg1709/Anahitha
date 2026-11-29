import React from 'react';

/**
 * Official Lavender Healthcare Textarea Component
 * Multi-line input with accessible label, error message, and helper text.
 */
export const Textarea = React.forwardRef(function Textarea(
  {
    label,
    error,
    helperText,
    id,
    disabled = false,
    required = false,
    rows = 4,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const helperId = `${textareaId}-helper`;

  return (
    <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs sm:text-sm font-sans font-medium text-main-text flex items-center justify-between"
        >
          <span>
            {label}
            {required && <span className="text-emergency ml-1">*</span>}
          </span>
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={`
          w-full bg-warm-white text-main-text placeholder:text-text-tertiary
          border rounded-xl font-sans text-sm sm:text-base leading-relaxed
          p-3 transition-all duration-150 ease-warm
          focus:outline-none focus:ring-2 focus:ring-primary-violet/20 focus:border-primary-violet
          disabled:bg-pale-lilac disabled:text-text-tertiary disabled:cursor-not-allowed
          resize-y min-h-[96px]
          ${
            error
              ? 'border-error focus:border-error focus:ring-error/20'
              : 'border-border-standard hover:border-border-strong'
          }
          ${className}
        `.trim()}
        {...props}
      />

      {error ? (
        <p id={errorId} className="text-xs text-error font-sans font-medium mt-0.5" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-secondary-text font-sans mt-0.5">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

Textarea.displayName = 'Textarea';
