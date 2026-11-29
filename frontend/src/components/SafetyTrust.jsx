import { ShieldAlert, Stethoscope, FileX, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'
import {
  MaskedHeading,
  MaskedReveal,
  FadeUp,
  StaggerGroup,
  StaggerItem,
} from './reveal/EditorialReveal'

export default function SafetyTrust() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const safetyPoints = [
    {
      title: 'Not a Licensed Doctor',
      desc: 'Dr. Anahitha is an experimental AI web assistant built for learning and informational conversation. She is not a physician, therapist, or healthcare provider.',
      icon: Stethoscope,
      status: 'Current Boundary',
    },
    {
      title: 'Never Diagnoses or Prescribes',
      desc: 'This application cannot evaluate lab tests, identify illnesses, suggest medications, or alter medical treatment plans in any way.',
      icon: FileX,
      status: 'Current Boundary',
    },
    {
      title: 'Not for Medical Emergencies',
      desc: 'This tool cannot handle urgent health crises, cannot send help, and must never be used when immediate medical attention is required.',
      icon: ShieldAlert,
      status: 'Current Boundary',
    },
    {
      title: 'Real-time Emergency Screening',
      desc: 'Rule-based emergency detection runs in your browser and on the backend before any AI call, immediately intercepting critical symptoms with 112 guidance.',
      icon: ShieldAlert,
      status: 'Active Safeguard',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="safety"
      className="py-12 sm:py-16 md:py-20 bg-[#FAF8FD] relative scroll-mt-20 lg:scroll-mt-24"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white border border-lavender p-6 sm:p-10 lg:p-12 shadow-sm relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Clear Honest Boundaries with Coordinated Reveal */}
            <div className="lg:col-span-5 space-y-6">
              <MaskedReveal delay={0.02}>
                <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-blush text-plum border border-rose/30 typo-eyebrow text-xs font-semibold uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-plum" />
                  <span>Safety &amp; Clinical Boundaries</span>
                </div>
              </MaskedReveal>

              <MaskedHeading
                as="h2"
                delay={0.06}
                stagger={0.1}
                className="typo-section-heading font-sans text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight leading-[1.15]"
                lines={['Clear Boundaries.', 'Honest Capabilities.']}
              />

              <FadeUp delay={0.16} as="p" className="typo-subheading text-base sm:text-lg text-plum/85 leading-relaxed font-normal">
                Dr. Anahitha is designed with strict safety boundaries and healthcare guardrails. We believe healthcare-adjacent
                technology must be completely transparent about what it can and cannot do.
              </FadeUp>

              <FadeUp delay={0.24}>
                <div className="p-4 rounded-2xl bg-white/95 border border-lavender shadow-sm typo-body-secondary text-xs sm:text-sm text-plum/85 space-y-1">
                  <strong className="block font-bold text-plum">Essential Notice:</strong>
                  <p className="text-plum/80 leading-relaxed">
                    Always consult a qualified medical professional for health questions, diagnoses,
                    or treatment decisions. Never delay seeking professional care because of something
                    you read in an AI application.
                  </p>
                </div>
              </FadeUp>

              <FadeUp delay={0.3}>
                <Link
                  to="/safety"
                  className="btn-interactive typo-button inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-secondary-bg border border-lavender text-plum font-semibold text-xs hover:bg-lavender-light/40 transition-all shadow-2xs"
                >
                  <span>Explore Complete Safety &amp; Clinical Guardrails</span>
                  <ArrowRight className="w-3.5 h-3.5 text-plum" />
                </Link>
              </FadeUp>
            </div>

            {/* Right Column: 4 Grounded Cards with Sequential Stagger */}
            <StaggerGroup
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4"
              staggerDelay={0.08}
            >
              {safetyPoints.map((item, idx) => {
                const IconComponent = item.icon
                const isPlanned = item.status === 'Planned Feature'
                const staggerClass = `stagger-${idx + 1}`

                return (
                  <StaggerItem key={item.title} className="h-full">
                    <div
                      className={`card-interactive group p-6 rounded-3xl bg-white/95 border border-lavender/70 shadow-xs flex flex-col justify-between h-full ${staggerClass}`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-12 h-12 rounded-2xl bg-lavender-light border border-lavender flex items-center justify-center text-plum group-hover:scale-105 transition-transform duration-200">
                            <IconComponent className="w-6 h-6 text-plum" />
                          </div>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                              isPlanned
                                ? 'bg-lavender-light text-plum border-lavender'
                                : 'bg-blush text-plum border-rose/30'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <h3 className="typo-card-heading text-base sm:text-lg font-bold text-plum mb-2">
                          {item.title}
                        </h3>
                        <p className="typo-body-secondary text-xs sm:text-sm text-plum/80 leading-relaxed font-normal">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                )
              })}
            </StaggerGroup>
          </div>
        </div>
      </div>
    </section>
  )
}
