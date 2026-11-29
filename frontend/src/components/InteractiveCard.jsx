import { useState, useRef } from 'react'
import { Sparkles } from 'lucide-react'

/**
 * InteractiveCard
 * Implements Option 2: Overlay Reveal for landing page cards.
 *
 * Requirements:
 * - Card maintains fixed dimensions during interaction (no expansion/resizing).
 * - Default state: Icon/visual, title, and concise description.
 * - Desktop interaction: Smoothly reveals additional descriptive text on hover. Returns to default on mouse leave.
 * - Mobile interaction: Tapping toggles additional text; second tap hides it.
 * - Accessibility: Keyboard accessible (Enter/Space to toggle, Escape to close, visible focus rings, aria-expanded).
 * - Reduced motion: Respects prefers-reduced-motion with instant opacity transitions.
 * - Aesthetics: Professional healthcare styling with white, lavender, and restrained green accents.
 */
export default function InteractiveCard({
  icon: Icon,
  badge,
  title,
  tagline,
  stepNumber,
  description,
  detailText,
  keyPoints = [],
  footerNote,
  iconBg = 'bg-lavender-light text-plum',
  borderColor = 'border-lavender/60',
  accent = 'bg-white',
  staggerClass = '',
  className = '',
}) {
  const [isRevealed, setIsRevealed] = useState(false)

  const handleMouseEnter = () => {
    // In touch-only devices without hover capability, ignore mouseenter
    if (typeof window !== 'undefined' && window.matchMedia) {
      const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches
      if (isTouchOnly) return
    }
    setIsRevealed(true)
  }

  const handleMouseLeave = () => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches
      if (isTouchOnly) return
    }
    setIsRevealed(false)
  }

  const handleClick = () => {
    setIsRevealed((prev) => !prev)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsRevealed((prev) => !prev)
    } else if (e.key === 'Escape' && isRevealed) {
      e.preventDefault()
      setIsRevealed(false)
    }
  }

  const handleFocus = () => {
    setIsRevealed(true)
  }

  const handleBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsRevealed(false)
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={isRevealed}
      aria-label={`${title}. ${isRevealed ? 'Hide details' : 'Show additional details'}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`reveal-item ${staggerClass} card-interactive group relative rounded-3xl p-5 sm:p-6 lg:p-7 ${accent} border ${borderColor} shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-plum/60 focus-visible:ring-offset-2 select-none min-h-[300px] sm:min-h-[320px] lg:min-h-[340px] h-full ${className}`}
    >
      {/* Top Header & Identity Area - Always Visible and Preserved */}
      <div>
        <div className="flex items-center justify-between mb-4">
          {stepNumber ? (
            <div className="flex items-center space-x-3">
              <span className="font-sans text-2xl font-bold text-plum/30">
                {stepNumber}
              </span>
              {Icon && (
                <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center text-plum shadow-xs group-hover:scale-105 transition-transform duration-200`}>
                  <Icon className="w-5 h-5 text-plum" />
                </div>
              )}
            </div>
          ) : (
            Icon && (
              <div
                className={`w-12 h-12 rounded-2xl ${iconBg} border border-lavender/40 flex items-center justify-center text-plum shadow-xs group-hover:scale-105 transition-transform duration-200`}
              >
                <Icon className="w-6 h-6 text-plum" />
              </div>
            )
          )}

          {badge && (
            <span className="typo-badge text-[11px] font-semibold tracking-wide uppercase px-2.5 py-1 rounded-full bg-[#FAF8FD] border border-lavender/50 text-plum/80 shadow-2xs">
              {badge}
            </span>
          )}
        </div>

        <h3 className="typo-card-heading text-lg sm:text-xl font-bold text-plum mb-1.5 leading-snug">
          {title}
        </h3>

        {tagline && (
          <div className="typo-badge text-[11px] font-semibold text-plum/70 tracking-wide uppercase mb-2">
            {tagline}
          </div>
        )}
      </div>

      {/* Body Area: Preserves original card bounds with seamless overlay reveal */}
      <div className="relative flex-grow mt-2 min-h-[130px] flex flex-col justify-between">
        {/* Default State Description */}
        <div
          className={`transition-opacity duration-300 motion-reduce:transition-none flex flex-col justify-between h-full ${
            isRevealed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <p className="typo-body-secondary text-xs sm:text-sm text-plum/80 leading-relaxed font-normal">
            {description}
          </p>

          <div className="pt-3 mt-auto inline-flex items-center space-x-1.5 typo-badge text-[11px] font-semibold text-plum/70 group-hover:text-plum transition-colors">
            <span className="text-rose font-bold">✦</span>
            <span>Tap or hover for clinical context</span>
          </div>
        </div>

        {/* Option 2 Overlay Reveal Layer */}
        <div
          className={`absolute inset-0 rounded-2xl bg-gradient-to-b from-white/98 via-[#FAF8FD]/98 to-lavender-light/95 border border-lavender/70 p-3 sm:p-4 flex flex-col justify-between shadow-xs transition-all duration-300 motion-reduce:transition-none ${
            isRevealed
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
          aria-hidden={!isRevealed}
        >
          <div className="space-y-2 overflow-y-auto pr-0.5">
            <p className="typo-body-secondary text-xs sm:text-sm text-plum/90 font-medium leading-relaxed">
              {detailText || description}
            </p>

            {keyPoints && keyPoints.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {keyPoints.map((point, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-lavender/60 text-plum text-[10px] font-semibold tracking-wide shadow-2xs"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5 shrink-0" />
                    {point}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 mt-2 border-t border-lavender/40 flex items-center justify-between text-[10px] font-semibold text-plum/60">
            <span className="flex items-center space-x-1 text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Evidence Grounded</span>
            </span>
            <span className="text-plum/50 group-hover:text-plum/70 transition-colors">
              Tap to close
            </span>
          </div>
        </div>
      </div>

      {/* Card Base Footer */}
      <div className="mt-4 pt-3 border-t border-lavender/40 text-[11px] font-semibold text-plum/60 flex items-center justify-between">
        <span>{footerNote || 'Educational & Supportive'}</span>
        <Sparkles className="w-3.5 h-3.5 text-rose shrink-0" />
      </div>
    </div>
  )
}
