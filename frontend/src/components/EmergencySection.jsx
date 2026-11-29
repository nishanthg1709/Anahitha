import { Link } from 'react-router-dom'
import { PhoneCall, AlertCircle, ShieldAlert, MessageCircle, ArrowRight, BookOpen } from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { MaskedReveal, MaskedHeading, FadeUp } from './reveal/EditorialReveal'

export default function EmergencySection({ onOpenModal }) {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  return (
    <section
      ref={sectionRef}
      id="emergency-chat"
      className="py-10 sm:py-14 bg-gradient-to-b from-[#FAF8FD] to-blush/30 relative scroll-mt-20"
    >
      <div id="emergency" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Urgent Emergency & Chat Card: Immediate availability with subtle entrance */}
        <FadeUp duration={0.45} yOffset={10} className="rounded-3xl bg-white border-2 border-emergency-red/40 p-5 sm:p-7 lg:p-9 shadow-xl shadow-emergency-red/10 overflow-hidden relative">
          {/* Red Accent Bar */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-emergency-red" />

          <div className="max-w-2xl mx-auto text-center space-y-3.5 sm:space-y-4">
            {/* Subtle Emergency Indicator with Pulsing Beacon */}
            <MaskedReveal delay={0.02}>
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-red-50 text-emergency-red border border-emergency-red/30 typo-eyebrow text-xs font-bold uppercase tracking-wider shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emergency-red opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emergency-red animate-subtle-pulse" />
                </span>
                <ShieldAlert className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>Immediate Assistance • No Account Needed</span>
              </div>
            </MaskedReveal>

            {/* Heading with Masked Reveal */}
            <MaskedHeading
              as="h2"
              delay={0.05}
              className="typo-section-heading font-sans text-2xl sm:text-3xl lg:text-4xl font-bold text-plum tracking-tight leading-[1.15]"
              lines={['24/7 Emergency Chat']}
            />

            <p className="typo-subheading text-sm sm:text-base text-plum/85 leading-relaxed font-normal">
              Need urgent guidance? Access emergency assistance information from Dr. Anahitha without creating an account or signing in.
            </p>

            {/* High-Contrast Critical Notice - Always Clear, Immediate & Prominent */}
            <div className="p-3 sm:p-3.5 rounded-xl bg-blush/60 border border-rose/30 text-plum typo-body-secondary text-xs sm:text-sm leading-relaxed">
              <div className="flex items-start justify-center space-x-2.5">
                <AlertCircle className="w-4 h-4 text-emergency-red shrink-0 mt-0.5" />
                <p className="text-left font-medium">
                  <strong>Critical Notice:</strong> Dr. Anahitha is an AI companion and{' '}
                  <span className="underline decoration-emergency-red font-semibold">
                    cannot contact emergency services or dispatch help
                  </span>{' '}
                  for you. If you or someone around you needs immediate medical attention, call
                  emergency responders right away.
                </p>
              </div>
            </div>

            {/* Action Cards: Primary Emergency Chat + Direct Call 112 - Immediately available */}
            <div className="pt-1.5 max-w-xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
              {/* Primary CTA: Start Emergency Chat */}
              <Link
                to="/emergency-chat"
                className="btn-interactive w-full p-4 sm:p-5 rounded-2xl bg-plum text-white flex flex-col justify-between shadow-lg shadow-plum/20 hover:bg-plum/90 hover:shadow-xl group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2.5 bg-white/10 rounded-xl text-rose group-hover:scale-105 transition-transform duration-200">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-white">
                    Guest Mode
                  </span>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-rose">
                    Immediate Guidance
                  </div>
                  <div className="text-lg font-bold font-sans tracking-tight mt-0.5 mb-1">
                    Start Emergency Chat
                  </div>
                  <p className="typo-body-secondary text-xs text-lavender-light/90 leading-relaxed font-normal">
                    Private &amp; unrecorded. No login or signup required.
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-rose">
                  <span>Open Emergency Chat</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                </div>
              </Link>

              {/* Direct Tap-to-Call 112 Action */}
              <a
                href="tel:112"
                className="btn-interactive w-full p-4 sm:p-5 rounded-2xl bg-emergency-red text-white flex flex-col justify-between shadow-lg shadow-emergency-red/25 hover:bg-red-700 hover:shadow-xl group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2.5 bg-white/20 rounded-xl text-white group-hover:scale-105 transition-transform duration-200">
                    <PhoneCall className="w-5 h-5 animate-pulse" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-emergency-red shadow-xs">
                    Tap to Call
                  </span>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-white/90">
                    National Helpline (India)
                  </div>
                  <div className="text-2xl font-bold font-sans tracking-tight mt-0.5 mb-1">
                    Call 112
                  </div>
                  <p className="typo-body-secondary text-xs text-white/90 leading-relaxed font-normal">
                    Direct voice connection to emergency medical dispatch.
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-white/20 flex items-center justify-between text-xs font-bold text-white">
                  <span>Dial 112 Now</span>
                  <PhoneCall className="w-3.5 h-3.5" />
                </div>
              </a>
            </div>

            {/* Quick Links & Disclaimer */}
            <div className="pt-1 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-plum/75">
              <Link
                to="/emergency"
                className="inline-flex items-center space-x-1.5 hover:text-plum underline underline-offset-4 transition-colors duration-200"
              >
                <BookOpen className="w-3.5 h-3.5 text-emergency-red" />
                <span>Browse First-Aid Guides</span>
              </Link>
              <span>•</span>
              {onOpenModal && (
                <button
                  type="button"
                  onClick={onOpenModal}
                  className="hover:text-emergency-red underline underline-offset-4 cursor-pointer transition-colors duration-200"
                >
                  View Emergency Notice &amp; Boundaries
                </button>
              )}
            </div>

            <p className="text-[11px] sm:text-xs text-plum/70 text-center font-medium">
              Outside India? Dial your local emergency number. ANAHITHA cannot contact emergency services or dispatch help for you.
            </p>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}
