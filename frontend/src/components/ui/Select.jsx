import React from 'react';

/**
 * Official Lavender Healthcare Select Component
 * Form select with accessible label, error state, and lavender focus styles.
 */
export const Select = React.forwardRef(function Select(
  {
    label,
    error,
    helperText,
    id,
    options = [],
    disabled = false,
    required = false,
    placeholder,
    className = '',
    containerClassName = '',
    children,
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  return (
    <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs sm:text-sm font-sans font-medium text-main-text flex items-center justify-between"
        >
          <span>
            {label}
            {required && <span className="text-emergency ml-1">*</span>}
          </span>
        </label>
      )}

      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`
            w-full bg-warm-white text-main-text appearance-none
            border rounded-xl font-sans text-sm sm:text-base leading-normal
            py-2.5 pl-3.5 pr-10 transition-all duration-150 ease-warm
            focus:outline-none focus:ring-2 focus:ring-primary-violet/20 focus:border-primary-violet
            disabled:bg-pale-lilac disabled:text-text-tertiary disabled:cursor-not-allowed
            cursor-pointer
            ${
              error
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-border-standard hover:border-border-strong'
            }
            ${className}
          `.trim()}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.length > 0
            ? options.map((opt) =>
                typeof opt === 'string' ? (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ) : (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                )
              )
            : children}
        </select>

        <div className="absolute right-3.5 text-text-tertiary pointer-events-none flex items-center">
          <svg
            className="w-4 h-4 fill-none stroke-current"
            viewBox="0 0 24 24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </div>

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

Select.displayName = 'Select';
