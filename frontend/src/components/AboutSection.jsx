import { Sparkles, Shield, Compass, HeartPulse } from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function AboutSection() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const pillars = [
    {
      icon: Sparkles,
      title: 'Biophilic Clinical Architecture',
      tagline: 'Designed for Cognitive Calm',
      description:
        'The Sanctuary Solarium replaces sterile medical anxiety with dawn lighting, organic curves, terrazzo textures, and acoustic serenity — creating an environment where health conversations feel restorative.',
      badge: 'Solarium Design',
      accent: 'border-lavender bg-white/80',
      iconBg: 'bg-lavender-light text-plum',
    },
    {
      icon: HeartPulse,
      title: 'Empathetic Health Communication',
      tagline: 'Translating Clinical Complexity',
      description:
        'Medical jargon can be overwhelming. Dr. Anahitha bridges the gap by translating complex clinical concepts into clear, empathetic, and evidence-grounded educational guidance.',
      badge: 'Humanized AI',
      accent: 'border-rose/30 bg-white/80',
      iconBg: 'bg-blush text-plum',
    },
    {
      icon: Compass,
      title: 'Doctor Visit Preparation',
      tagline: 'Empowering Patient Collaboration',
      description:
        'ANAHITHA helps you organize your symptoms, understand lab ranges, and draft clear, prioritized questions to bring directly to your licensed healthcare provider.',
      badge: 'Clinical Partner',
      accent: 'border-lavender bg-white/80',
      iconBg: 'bg-lavender-light text-plum',
    },
  ]

  const highlights = [
    { label: 'Zero Diagnostic Overreach', sub: 'Strictly educational and non-prescriptive' },
    { label: 'Instant Emergency Screening', sub: 'Active pre-AI red-flag 112 interception' },
    { label: 'Private & Secure History', sub: 'Encrypted sessions with one-click deletion' },
    { label: 'Verified Reference Grounding', sub: 'Educational context from trusted literature' },
  ]

  return (
    <section
      ref={sectionRef}
      id="about"
      className="py-16 sm:py-24 bg-gradient-to-b from-[#FAF8FD] via-lavender-light/20 to-[#FAF8FD] relative scroll-mt-20 overflow-hidden"
    >
      {/* Decorative ambient blurred aura */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-lavender/20 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-0 w-96 h-96 bg-rose/15 rounded-full blur-[120px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="reveal-group text-center max-w-3xl mx-auto space-y-4">
          <div className="reveal-item inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
            <Shield className="w-3.5 h-3.5 text-plum" />
            <span className="text-xs font-semibold tracking-wide uppercase text-plum">
              About ANAHITHA
            </span>
          </div>

          <h2 className="reveal-item stagger-1 font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight">
            A Compassionate Sanctuary for Health Discovery
          </h2>

          <p className="reveal-item reveal-fade stagger-2 text-base sm:text-lg text-plum/80 leading-relaxed font-normal">
            We believe that exploring health information should feel calm, safe, and transparent.
            ANAHITHA combines an interactive biophilic 3D solarium with evidence-grounded AI guidance to support your personal wellness journey.
          </p>
        </div>

        {/* 3 Core Pillars */}
        <div className="reveal-group grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-12">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon
            return (
              <div
                key={pillar.title}
                className={`reveal-item stagger-${idx + 1} rounded-3xl p-6 sm:p-8 border shadow-sm backdrop-blur-md transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${pillar.accent}`}
              >
                <div className="flex items-center justify-between pb-6">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${pillar.iconBg}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full bg-[#FAF8FD] border border-lavender/50 text-plum/70">
                    {pillar.badge}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-plum">
                    {pillar.title}
                  </h3>
                  <div className="text-xs font-semibold text-plum/60 tracking-wide uppercase">
                    {pillar.tagline}
                  </div>
                  <p className="text-sm text-plum/75 leading-relaxed pt-2">
                    {pillar.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Highlights Band */}
        <div className="reveal-group mt-12 sm:mt-16 rounded-3xl bg-white/90 border border-lavender/60 p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left divide-y sm:divide-y-0 sm:divide-x divide-lavender/40">
            {highlights.map((item, idx) => (
              <div key={item.label} className={`reveal-item stagger-${idx + 1} px-3 pt-3 sm:pt-0 sm:first:pl-0`}>
                <div className="font-serif text-lg font-bold text-plum">
                  {item.label}
                </div>
                <div className="text-xs text-plum/70 font-medium pt-1">
                  {item.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
