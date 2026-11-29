import { useRef, useMemo } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { Sparkles, ShieldCheck, Heart, BookOpen } from 'lucide-react'

/**
 * Approved Manifesto Statements
 * Editorial text conveying ANAHITHA's clinical philosophy without making
 * any unsupported medical, diagnostic, or therapeutic claims.
 */
export const MANIFESTO_PARAGRAPHS = [
  {
    id: 'heading',
    type: 'headline',
    tag: 'h2',
    text: 'Healthcare should never feel intimidating.',
    className:
      'font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.18] sm:leading-[1.15] mb-8 sm:mb-12 text-white',
  },
  {
    id: 'body-1',
    type: 'body',
    tag: 'p',
    text: 'Medical knowledge belongs to everyone. It should be easier to understand, grounded in evidence, and delivered with empathy.',
    className:
      'font-serif text-xl sm:text-2xl md:text-3xl lg:text-4xl font-normal leading-relaxed sm:leading-relaxed mb-8 sm:mb-12 text-white/90',
  },
  {
    id: 'body-2',
    type: 'body',
    tag: 'p',
    text: 'ANAHITHA exists to bring clarity to health conversations — helping people understand information, organize their concerns, and prepare for more meaningful conversations with healthcare professionals.',
    className:
      'font-serif text-lg sm:text-xl md:text-2xl lg:text-3xl font-normal leading-relaxed sm:leading-relaxed mb-10 sm:mb-14 text-white/85',
  },
  {
    id: 'principle',
    type: 'principle',
    tag: 'p',
    text: 'Not a replacement for doctors. A companion for clearer conversations.',
    className:
      'font-sans text-base sm:text-lg md:text-xl font-semibold tracking-wide text-rose-200 border-l-2 border-rose/70 pl-5 py-2.5 bg-white/[0.03] backdrop-blur-sm rounded-r-2xl max-w-2xl mx-auto text-left',
  },
]

/**
 * AnimatedWord Component
 * Smoothly transitions from muted grey to bright white as scroll progresses.
 * Respects prefers-reduced-motion by rendering in static high-contrast white.
 */
function AnimatedWord({
  word,
  progress,
  range,
  shouldReduceMotion,
  isHeadline = false,
}) {
  const opacity = useTransform(progress, range, [0.22, 1.0])
  const color = useTransform(
    progress,
    range,
    ['rgba(255, 255, 255, 0.22)', 'rgba(255, 255, 255, 1.0)']
  )

  if (shouldReduceMotion) {
    return (
      <span
        data-testid="manifesto-word"
        className="inline-block mr-[0.28em] text-white"
      >
        {word}
      </span>
    )
  }

  return (
    <motion.span
      data-testid="manifesto-word"
      style={{ opacity, color }}
      className={`inline-block mr-[0.28em] will-change-[color,opacity] ${
        isHeadline ? 'font-bold' : ''
      }`}
    >
      {word}
    </motion.span>
  )
}

export default function ManifestoSection() {
  const containerRef = useRef(null)
  const framerReducedMotion = useReducedMotion()
  const shouldReduceMotion = Boolean(
    framerReducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )

  // Track scroll progress through this section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.5'],
  })

  // Pre-calculate token ranges across all paragraphs for continuous progressive highlighting
  const tokenizedParagraphs = useMemo(() => {
    let currentGlobalIndex = 0

    // Count total words across all paragraphs
    const totalWords = MANIFESTO_PARAGRAPHS.reduce(
      (sum, p) => sum + p.text.split(' ').filter(Boolean).length,
      0
    )

    return MANIFESTO_PARAGRAPHS.map((paragraph) => {
      const words = paragraph.text.split(' ').filter(Boolean)
      const paragraphTokens = words.map((word) => {
        const start = currentGlobalIndex / totalWords
        // 1.5x overlap provides a smooth progressive lighting effect rather than abrupt on/off stepping
        const end = Math.min(1.0, start + 1.5 / totalWords)
        currentGlobalIndex++

        return {
          word,
          range: [start, end],
        }
      })

      return {
        ...paragraph,
        tokens: paragraphTokens,
      }
    })
  }, [])

  return (
    <section
      ref={containerRef}
      id="manifesto"
      aria-label="Healthcare Manifesto"
      data-testid="manifesto-section"
      className="relative min-h-[90vh] sm:min-h-screen py-24 sm:py-36 md:py-44 bg-[#0C0916] text-white overflow-hidden selection:bg-rose selection:text-white"
    >
      {/* ===============================================================
          1. REFINED SECTION TRANSITION GRADIENTS
          =============================================================== */}
      {/* Top Edge Transition into dark Manifesto */}
      <div
        className="absolute top-0 left-0 right-0 h-28 sm:h-36 bg-gradient-to-b from-[#FAF8FD]/15 via-[#0C0916]/80 to-[#0C0916] pointer-events-none z-10"
        aria-hidden="true"
      />

      {/* Atmospheric Ambient Light Glows */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[680px] h-[440px] rounded-full bg-plum/25 blur-[140px] pointer-events-none -z-0"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 right-1/6 w-[480px] h-[340px] rounded-full bg-lavender/10 blur-[120px] pointer-events-none -z-0"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/2 left-1/6 w-[360px] h-[360px] rounded-full bg-rose/10 blur-[130px] pointer-events-none -z-0"
        aria-hidden="true"
      />

      {/* Subtle Editorial Top Border Accent */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-48 sm:w-72 h-[1px] bg-gradient-to-r from-transparent via-lavender/40 to-transparent"
        aria-hidden="true"
      />

      {/* ===============================================================
          2. MANIFESTO EDITORIAL CONTENT
          =============================================================== */}
      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 lg:px-12 text-center flex flex-col items-center">
        {/* Eyebrow Pill Badge */}
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md mb-8 sm:mb-12 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-lavender" />
          <span className="text-[10px] sm:text-[11px] font-bold tracking-widest text-lavender-light uppercase">
            A Clinical Philosophy • Healthcare Manifesto
          </span>
        </div>

        {/* Paragraph 1: Editorial Headline (h2) */}
        <h2
          data-testid="manifesto-heading"
          className={tokenizedParagraphs[0].className}
        >
          <span className="sr-only">{tokenizedParagraphs[0].text}</span>
          <span aria-hidden="true">
            {tokenizedParagraphs[0].tokens.map((token, i) => (
              <AnimatedWord
                key={`h-${i}`}
                word={token.word}
                progress={scrollYProgress}
                range={token.range}
                shouldReduceMotion={shouldReduceMotion}
                isHeadline={true}
              />
            ))}
          </span>
        </h2>

        {/* Paragraph 2: Medical Knowledge belongs to everyone */}
        <p className={tokenizedParagraphs[1].className}>
          <span className="sr-only">{tokenizedParagraphs[1].text}</span>
          <span aria-hidden="true">
            {tokenizedParagraphs[1].tokens.map((token, i) => (
              <AnimatedWord
                key={`b1-${i}`}
                word={token.word}
                progress={scrollYProgress}
                range={token.range}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </span>
        </p>

        {/* Paragraph 3: ANAHITHA exists to bring clarity */}
        <p className={tokenizedParagraphs[2].className}>
          <span className="sr-only">{tokenizedParagraphs[2].text}</span>
          <span aria-hidden="true">
            {tokenizedParagraphs[2].tokens.map((token, i) => (
              <AnimatedWord
                key={`b2-${i}`}
                word={token.word}
                progress={scrollYProgress}
                range={token.range}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </span>
        </p>

        {/* Paragraph 4: Principle Callout Statement */}
        <div className="w-full flex justify-center mb-12 sm:mb-16">
          <p
            data-testid="manifesto-principle"
            className={tokenizedParagraphs[3].className}
          >
            <span className="sr-only">{tokenizedParagraphs[3].text}</span>
            <span aria-hidden="true">
              {tokenizedParagraphs[3].tokens.map((token, i) => (
                <AnimatedWord
                  key={`p-${i}`}
                  word={token.word}
                  progress={scrollYProgress}
                  range={token.range}
                  shouldReduceMotion={shouldReduceMotion}
                />
              ))}
            </span>
          </p>
        </div>

        {/* ===============================================================
            3. CORE ETHICAL REASSURANCE CHIPS
            =============================================================== */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-4 border-t border-white/[0.08] w-full max-w-3xl">
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] sm:text-xs text-white/70 font-medium">
            <BookOpen className="w-3.5 h-3.5 text-lavender shrink-0" />
            <span>Evidence-Grounded Literacy</span>
          </div>

          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] sm:text-xs text-white/70 font-medium">
            <Heart className="w-3.5 h-3.5 text-rose shrink-0" />
            <span>Non-Diagnostic Clinical Boundary</span>
          </div>

          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] sm:text-xs text-white/70 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Active Pre-AI 112 Safety Triage</span>
          </div>
        </div>
      </div>

      {/* ===============================================================
          4. REFINED BOTTOM TRANSITION GRADIENT
          =============================================================== */}
      {/* Bottom Edge Transition fading smoothly into About section */}
      <div
        className="absolute bottom-0 left-0 right-0 h-28 sm:h-36 bg-gradient-to-b from-transparent via-[#FAF8FD]/10 to-[#FAF8FD] pointer-events-none z-10"
        aria-hidden="true"
      />
    </section>
  )
}
