import React from 'react';

/**
 * Official Lavender Healthcare Card Component
 * Supports variants: 'default' | 'elevated' | 'accent' | 'panel'
 * Optional interactive state for clickable cards with subtle lift and lavender focus ring.
 */
export const Card = React.forwardRef(function Card(
  {
    children,
    as: Component = 'div',
    variant = 'default',
    interactive = false,
    className = '',
    onClick,
    ...props
  },
  ref
) {
  const variantStyles = {
    default: 'bg-warm-white border border-border-subtle shadow-xs',
    elevated: 'bg-warm-white border border-border-subtle shadow-md',
    accent: 'bg-soft-lavender border border-border-subtle',
    panel: 'bg-pale-lilac border border-border-standard',
  };

  const interactiveStyles = interactive
    ? 'cursor-pointer transition-all duration-200 ease-warm hover:-translate-y-1 hover:shadow-md active:translate-y-0 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-violet'
    : '';

  return (
    <Component
      ref={ref}
      onClick={onClick}
      tabIndex={interactive ? 0 : undefined}
      role={interactive && !props.role ? 'button' : props.role}
      className={`
        rounded-2xl sm:rounded-3xl p-5 sm:p-6 text-main-text
        ${variantStyles[variant] || variantStyles.default}
        ${interactiveStyles}
        ${className}
      `.trim()}
      {...props}
    >
      {children}
    </Component>
  );
});

Card.displayName = 'Card';

/**
 * Lavender Panel Component (Shortcut for soft background panels)
 */
export const Panel = React.forwardRef(function Panel(
  { children, className = '', ...props },
  ref
) {
  return (
    <Card ref={ref} variant="panel" className={className} {...props}>
      {children}
    </Card>
  );
});

Panel.displayName = 'Panel';
