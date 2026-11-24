import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, MessageCircle, ShieldAlert, Heart, ArrowRight, Compass } from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'

// Lazy-load Three.js 3D environment canvas chunk to guarantee zero layout shift
const EnvironmentCanvas = lazy(() => import('./environment/EnvironmentCanvas'))

export default function Hero() {
  const heroRef = useScrollReveal({ threshold: 0.02, rootMargin: '0px' })

  return (
    <section
      ref={heroRef}
      id="sanctuary"
      className="relative overflow-hidden pt-6 pb-16 md:pt-12 md:pb-24 lg:pb-32 bg-gradient-to-b from-[#FAF8FD] via-blush/20 to-[#FAF8FD] scroll-mt-24"
    >
      {/* Decorative biophilic ambient halos */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[450px] bg-lavender/30 blur-[130px] rounded-full pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-4 w-[400px] h-[400px] bg-blush/40 blur-[110px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
          {/* Group 1: Pill Badge & Editorial Headline (Mobile Item 1, Desktop Left Row 1) */}
          <div className="reveal-group lg:col-span-7 lg:row-start-1 space-y-4 sm:space-y-6">
            {/* Pill Badge */}
            <div className="reveal-item inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/70 shadow-xs">
              <Sparkles className="w-4 h-4 text-plum" />
              <span className="text-xs font-semibold tracking-wide text-plum uppercase">
                AI Health Companion • Sanctuary Solarium
              </span>
            </div>

            {/* Editorial Headline */}
            <h1 className="reveal-item stagger-1 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-plum leading-[1.12]">
              Your Clinical Sanctuary for Conversational Healthcare
            </h1>
          </div>

          {/* Group 2: 3D Sanctuary Solarium Stage (Mobile Item 2 - Immediately Visible Above the Fold; Desktop Right Col 8-12 Rows 1-2) */}
          <div className="lg:col-span-5 lg:row-start-1 lg:row-span-2 lg:col-start-8 flex justify-center lg:justify-end relative">
            <div className="relative max-w-sm sm:max-w-md w-full">
              {/* Soft ambient halo behind stage */}
              <div className="absolute -inset-4 rounded-[40px] bg-gradient-to-tr from-rose/30 via-lavender/40 to-blush/40 blur-2xl opacity-75 -z-10" />

              {/* 3D Viewport Card Wrapper with Glassmorphic Depth */}
              <div className="relative rounded-[36px] overflow-hidden bg-gradient-to-b from-white/95 via-blush/20 to-lavender-light/50 p-2.5 shadow-2xl border border-lavender/60">
                <div className="relative rounded-[30px] overflow-hidden aspect-[4/4.8] w-full bg-gradient-to-b from-[#FAF8FD] to-lavender-light/30">
                  {/* Interactive 3D Sanctuary Solarium Canvas */}
                  <Suspense
                    fallback={
                      <div className="environment-canvas-fallback">
                        <div className="environment-fallback-glow" />
                      </div>
                    }
                  >
                    <EnvironmentCanvas className="absolute inset-0 w-full h-full" />
                  </Suspense>

                  {/* Top-Right 3D Spatial Badge */}
                  <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-lavender/60 text-[10px] font-semibold text-plum/80 shadow-xs flex items-center space-x-1.5 pointer-events-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-lavender animate-pulse" />
                    <span>Sanctuary Atrium • 3D</span>
                  </div>

                  {/* Exploration Guidance Pill (Invites touch / tap interaction) */}
                  <div className="absolute bottom-18 left-4 right-4 text-center pointer-events-none">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-lavender/50 text-[10px] font-medium text-plum/70 shadow-xs">
                      <span className="text-rose">✦</span>
                      <span>Tap pedestal or rings to trigger diagnostic pulse</span>
                    </div>
                  </div>

                  {/* Companion Status Badge */}
                  <div className="absolute bottom-4 left-4 right-4 p-3 rounded-2xl bg-white/95 backdrop-blur-md border border-lavender/70 shadow-md flex items-center justify-between pointer-events-none">
                    <div className="flex items-center space-x-2.5">
                      <div className="relative">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-plum">Dr. Anahitha</div>
                        <div className="text-[10px] text-plum/70 font-medium">Educational Companion (English)</div>
                      </div>
                    </div>
                    <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Online
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Group 3: Narrative, CTAs & Trust Markers (Mobile Item 3, Desktop Left Row 2) */}
          <div className="reveal-group lg:col-span-7 lg:row-start-2 space-y-6 sm:space-y-8">
            {/* Healthcare Companion Narrative */}
            <p className="reveal-item reveal-fade stagger-2 text-base sm:text-lg lg:text-xl text-plum/80 leading-relaxed font-normal max-w-2xl">
              Meet <strong>Dr. Anahitha</strong> — an empathetic, educational AI healthcare companion designed to help you explore trusted medical resources, understand everyday health topics, and prepare for doctor visits in a calming biophilic environment.
            </p>

            {/* Primary & Secondary Call-to-Actions */}
            <div className="reveal-item stagger-3 flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 pt-2">
              <Link
                to="/chat"
                className="btn-interactive group inline-flex items-center justify-center space-x-3 px-8 py-4 rounded-full bg-plum text-white font-semibold text-base shadow-xl shadow-plum/20 hover:bg-plum/90 hover:shadow-2xl hover:shadow-plum/30 transition-all duration-200"
              >
                <MessageCircle className="w-5 h-5 text-rose transition-transform duration-200 group-hover:scale-110" />
                <span>Start Companion Conversation</span>
                <ArrowRight className="w-4 h-4 text-lavender-light opacity-80 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <a
                href="#capabilities"
                className="btn-interactive group inline-flex items-center justify-center space-x-2 px-6 py-4 rounded-full border border-plum/20 bg-white/70 text-plum font-semibold text-base hover:bg-lavender-light hover:border-lavender transition-all duration-200"
              >
                <Compass className="w-4 h-4 text-plum transition-transform duration-300 group-hover:rotate-45" />
                <span>Explore Capabilities</span>
              </a>
            </div>

            {/* Trust Markers & Emergency Protocol Notice */}
            <div className="reveal-item stagger-4 pt-4 flex flex-wrap items-center gap-y-3 gap-x-6 text-xs text-plum/75 font-medium border-t border-lavender/50">
              <div className="flex items-center space-x-1.5">
                <Heart className="w-4 h-4 text-plum shrink-0" />
                <span>Not a Doctor • No Diagnoses</span>
              </div>
              <a href="#emergency-chat" className="flex items-center space-x-1.5 hover:text-emergency-red transition-colors">
                <ShieldAlert className="w-4 h-4 text-emergency-red shrink-0" />
                <span className="underline decoration-emergency-red/40 decoration-1">Not for Emergencies (Call 112)</span>
              </a>
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Active Pre-AI Safety Screening</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
