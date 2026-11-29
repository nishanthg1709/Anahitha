import { motion, useReducedMotion } from 'framer-motion'

/**
 * Editorial Easing Curve
 * Matches cubic-bezier(0.33, 1, 0.68, 1) for a graceful, natural deceleration.
 */
export const EASE_EDITORIAL = [0.33, 1, 0.68, 1]

/**
 * Checks whether reduced motion is requested either via Framer Motion hook
 * or native window.matchMedia.
 */
export function useIsReducedMotion() {
  const framerReduced = useReducedMotion()
  const hasIO = typeof window !== 'undefined' && 'IntersectionObserver' in window
  return Boolean(
    !hasIO ||
      framerReduced ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

/**
 * MaskedHeading Component
 * Splits a major heading into distinct visual lines, each emerging from
 * behind an invisible overflow-hidden mask with staggered timing.
 *
 * Prevents clipping of descenders with calibrated bottom padding.
 * Falls back to instant static text when prefers-reduced-motion is active.
 *
 * @param {Object} props
 * @param {Array<React.ReactNode>} props.lines - Array of lines or line fragments
 * @param {string} [props.as='h2'] - Semantic HTML tag (h1, h2, h3, etc.)
 * @param {string} [props.className=''] - Outer container class
 * @param {string} [props.lineClassName=''] - Class for inner line content
 * @param {number} [props.delay=0.06] - Initial animation delay in seconds
 * @param {number} [props.stagger=0.1] - Stagger delay between lines in seconds
 * @param {number} [props.duration=0.82] - Duration per line in seconds
 */
export function MaskedHeading({
  lines,
  as: Component = 'h2',
  className = '',
  lineClassName = '',
  delay = 0.06,
  stagger = 0.1,
  duration = 0.82,
  ...rest
}) {
  const isReduced = useIsReducedMotion()

  if (isReduced) {
    return (
      <Component className={className} {...rest}>
        {lines.map((line, idx) => (
          <span key={idx} className="block">
            {line}
          </span>
        ))}
      </Component>
    )
  }

  return (
    <Component className={className} {...rest}>
      {lines.map((line, idx) => (
        <span
          key={idx}
          className="block overflow-hidden pb-1.5 -mb-1.5"
          data-testid="masked-heading-line"
        >
          <motion.span
            initial={{ y: '115%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{
              duration,
              delay: delay + idx * stagger,
              ease: EASE_EDITORIAL,
            }}
            className={`block will-change-[transform,opacity] ${lineClassName}`}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Component>
  )
}

/**
 * MaskedReveal Component
 * Wraps a single short element (eyebrow, title, or button) in an invisible mask
 * where the content slides upward into view.
 */
export function MaskedReveal({
  children,
  as: Component = 'div',
  className = '',
  innerClassName = '',
  delay = 0,
  duration = 0.72,
  yOffset = '112%',
  ...rest
}) {
  const isReduced = useIsReducedMotion()
  const MotionTag = Component === 'p' || Component === 'span' ? motion.span : motion.div

  if (isReduced) {
    return (
      <Component className={className} {...rest}>
        {children}
      </Component>
    )
  }

  return (
    <Component
      className={`overflow-hidden pb-1 -mb-1 ${className}`}
      {...rest}
    >
      <MotionTag
        initial={{ y: yOffset, opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{
          duration,
          delay,
          ease: EASE_EDITORIAL,
        }}
        className={`block will-change-[transform,opacity] ${innerClassName}`}
      >
        {children}
      </MotionTag>
    </Component>
  )
}

/**
 * FadeUp Component
 * Subtle opacity and vertical translation reveal for supporting paragraphs,
 * avoiding abrupt pop-in while ensuring rapid legibility.
 */
export function FadeUp({
  children,
  as: Component = 'div',
  delay = 0,
  duration = 0.65,
  yOffset = 18,
  className = '',
  ...rest
}) {
  const isReduced = useIsReducedMotion()
  const MotionTag = Component === 'p' || Component === 'span' ? motion.span : motion.div

  if (isReduced) {
    return (
      <Component className={className} {...rest}>
        {children}
      </Component>
    )
  }

  return (
    <Component className={className} {...rest}>
      <MotionTag
        initial={{ y: yOffset, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{
          duration,
          delay,
          ease: EASE_EDITORIAL,
        }}
        className="block will-change-[transform,opacity]"
      >
        {children}
      </MotionTag>
    </Component>
  )
}

/**
 * StaggerGroup Component
 * Coordinates staggered reveals across child items using Framer Motion variants.
 * Uses a single viewport trigger to minimize scroll evaluation overhead.
 */
export function StaggerGroup({
  children,
  className = '',
  staggerDelay = 0.08,
  delayChildren = 0.06,
  ...rest
}) {
  const isReduced = useIsReducedMotion()

  if (isReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren,
          },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/**
 * StaggerItem Component
 * Individual item participating in a parent StaggerGroup sequence.
 */
export function StaggerItem({
  children,
  className = '',
  yOffset = 18,
  duration = 0.62,
  ...rest
}) {
  const isReduced = useIsReducedMotion()

  if (isReduced) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: yOffset },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration,
            ease: EASE_EDITORIAL,
          },
        },
      }}
      className={`will-change-[transform,opacity] ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  )
}
