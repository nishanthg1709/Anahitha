import React from 'react';

/**
 * Official Lavender Healthcare Input Component
 * Accessible input with label, optional error message, helper text, and icon slots.
 */
export const Input = React.forwardRef(function Input(
  {
    label,
    error,
    helperText,
    id,
    startIcon: StartIcon,
    endIcon: EndIcon,
    disabled = false,
    required = false,
    className = '',
    containerClassName = '',
    type = 'text',
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs sm:text-sm font-sans font-medium text-main-text flex items-center justify-between"
        >
          <span>
            {label}
            {required && <span className="text-emergency ml-1">*</span>}
          </span>
        </label>
      )}

      <div className="relative flex items-center">
        {StartIcon && (
          <div className="absolute left-3.5 text-text-tertiary pointer-events-none flex items-center">
            <StartIcon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : helperText ? helperId : undefined
          }
          className={`
            w-full bg-warm-white text-main-text placeholder:text-text-tertiary
            border rounded-xl font-sans text-sm sm:text-base leading-normal
            transition-all duration-150 ease-warm
            focus:outline-none focus:ring-2 focus:ring-primary-violet/20 focus:border-primary-violet
            disabled:bg-pale-lilac disabled:text-text-tertiary disabled:cursor-not-allowed
            ${StartIcon ? 'pl-10' : 'pl-3.5'}
            ${EndIcon ? 'pr-10' : 'pr-3.5'}
            py-2.5
            ${
              error
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-border-standard hover:border-border-strong'
            }
            ${className}
          `.trim()}
          {...props}
        />

        {EndIcon && (
          <div className="absolute right-3.5 text-text-tertiary pointer-events-none flex items-center">
            <EndIcon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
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

Input.displayName = 'Input';
