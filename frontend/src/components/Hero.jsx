import { Link } from 'react-router-dom'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function Hero() {
  const heroRef = useScrollReveal({ threshold: 0.02, rootMargin: '0px' })

  return (
    <section
      ref={heroRef}
      id="sanctuary"
      aria-label="Clinical Healthcare AI Hero"
      className="w-full relative overflow-hidden py-8 sm:py-12 lg:py-16"
    >
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Narrative Column: Headline, Supporting Sentence, Prominent CTA */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-bold tracking-tight text-deep-plum leading-[1.08] sm:leading-[1.05]">
              Your Health, With a Little More Care.
            </h1>

            <p className="font-sans text-lg sm:text-xl lg:text-2xl text-secondary-text font-normal max-w-xl leading-relaxed">
              Meet Dr. Anahitha, your AI healthcare companion.
            </p>

            <div className="pt-2">
              <Link
                to="/chat"
                className="btn-interactive group inline-flex items-center justify-center space-x-2.5 px-8 py-4 rounded-full bg-deep-plum text-white font-semibold text-base sm:text-lg shadow-sm hover:bg-[#2D2240] transition-all duration-200"
              >
                <MessageCircle className="w-5 h-5 text-lavender-accent transition-transform duration-200 group-hover:scale-110" />
                <span>Start Health Chat</span>
                <ArrowRight className="w-4 h-4 text-pale-lilac transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Master Character Image Showcase (Dr. Anahitha) */}
          <div
            className="lg:col-span-5 flex flex-col items-center justify-center w-full relative pointer-events-auto select-none"
            aria-label="Clinical AI Assistant Preview"
            data-testid="character-stage"
          >
            {/* Subtle decorative lavender glow backdrop */}
            <div className="absolute -inset-4 bg-gradient-to-tr from-pale-lilac/40 via-soft-lavender/30 to-lavender-accent/30 rounded-3xl blur-2xl -z-10 opacity-70 pointer-events-none" />

            <div className="relative rounded-3xl bg-warm-white/80 border border-border-standard p-4 sm:p-6 shadow-sm flex items-center justify-center overflow-hidden w-full max-w-sm sm:max-w-md">
              <img
                src="/dr-anahitha.png"
                alt="Dr. Anahitha - Virtual AI Healthcare Companion"
                className="w-full h-auto max-h-[360px] sm:max-h-[420px] lg:max-h-[460px] object-contain drop-shadow-md rounded-2xl mx-auto transition-transform duration-300 hover:scale-[1.02]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
