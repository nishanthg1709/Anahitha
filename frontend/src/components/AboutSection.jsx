import { Sparkles, Shield, Compass, HeartPulse, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'
import InteractiveCard from './InteractiveCard'
import {
  MaskedHeading,
  MaskedReveal,
  FadeUp,
  StaggerGroup,
  StaggerItem,
} from './reveal/EditorialReveal'

export default function AboutSection() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const pillars = [
    {
      icon: Sparkles,
      title: 'Human-Centered Digital Design',
      tagline: 'Engineered for Cognitive Serenity',
      description:
        'ANAHITHA replaces overwhelming medical search tables with clean visual hierarchy, calming design tokens, and clear explanations — creating an environment where health conversations feel restorative.',
      detailText:
        'Designed to lower patient anxiety and eliminate clinical confusion. Every layout, card, and interaction is engineered around health literacy standards (6th–8th grade readability) to foster calm understanding.',
      keyPoints: ['Cognitive calm', 'Health literacy standards', 'Stress reduction'],
      badge: 'Human-Centered AI',
      accent: 'bg-white/90',
      iconBg: 'bg-lavender-light text-plum',
      borderColor: 'border-lavender',
    },
    {
      icon: HeartPulse,
      title: 'Empathetic Health Communication',
      tagline: 'Translating Clinical Complexity',
      description:
        'Medical jargon can be overwhelming. Dr. Anahitha bridges the gap by translating complex clinical concepts into clear, empathetic, and evidence-grounded educational guidance.',
      detailText:
        'Applies validated health literacy principles (6th–8th grade readability) alongside active listening patterns. Demystifies anatomical and pathological terms without sacrificing clinical precision.',
      keyPoints: ['Health literacy standards', 'Demystified terminology', 'Active listening'],
      badge: 'Communication Model',
      accent: 'bg-white/90',
      iconBg: 'bg-blush/60 text-plum',
      borderColor: 'border-rose/30',
    },
    {
      icon: Compass,
      title: 'Grounded Patient Autonomy',
      tagline: 'Preparing You for Consultations',
      description:
        'Dr. Anahitha never makes clinical diagnoses or prescribes medications. Instead, she empowers you to organize your health timeline and formulate prioritized questions for your licensed physician.',
      detailText:
        'Generates prioritized consultation briefs that organize your symptoms, duration, and specific questions into a structured format to optimize short clinical appointments.',
      keyPoints: ['Structured timelines', 'Prioritized doctor questions', 'Patient empowerment'],
      badge: 'Patient Autonomy',
      accent: 'bg-white/90',
      iconBg: 'bg-lavender-light text-plum',
      borderColor: 'border-lavender',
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
      className="py-16 sm:py-24 bg-gradient-to-b from-[#FAF8FD] via-lavender-light/20 to-[#FAF8FD] relative scroll-mt-20 lg:scroll-mt-24 overflow-hidden"
    >
      {/* Decorative ambient blurred aura */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-lavender/20 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-0 w-96 h-96 bg-rose/15 rounded-full blur-[120px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header: Editorial Presentation with Masked Reveals */}
        <div className="space-y-6 max-w-4xl mx-auto text-center lg:text-left">
          {/* Eyebrow Pill with Masked Reveal */}
          <MaskedReveal delay={0.02}>
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-lavender/70 shadow-2xs">
              <Shield className="w-3.5 h-3.5 text-plum" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider uppercase text-plum">
                About ANAHITHA • A Compassionate Sanctuary for Health Discovery
              </span>
            </div>
          </MaskedReveal>

          {/* Masked Editorial Headline */}
          <MaskedHeading
            as="h2"
            delay={0.08}
            stagger={0.12}
            className="typo-section-heading font-sans text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight leading-[1.15]"
            lines={[
              'Bridging Clinical Complexity',
              <span key="sub" className="block sm:inline">
                <span className="italic font-normal text-rose-dark/90">with the Serenity of</span>{' '}
                <span className="bg-gradient-to-r from-plum via-[#5A3846] to-plum bg-clip-text text-transparent">
                  Intelligent Healthcare Design
                </span>
              </span>,
            ]}
          />

          {/* Two-Column Editorial Narrative & Architectural Rationale */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 pt-2 items-center text-left">
            <div className="lg:col-span-7 space-y-3.5">
              <FadeUp delay={0.18} as="p" className="typo-subheading text-base sm:text-lg text-plum/85 leading-relaxed font-normal">
                We believe exploring health information should feel calm, safe, and transparent.
                ANAHITHA replaces sterile search tables and clinical anxiety with an intuitive, calming clinical sanctuary paired with compassionate AI guidance.
              </FadeUp>
              <FadeUp delay={0.26} as="p" className="typo-body text-sm sm:text-base text-plum/80 leading-relaxed font-normal">
                Designed to translate complex clinical terminology into clear, empathetic educational guidance, Dr. Anahitha helps you organize symptoms, understand lab ranges, and formulate prioritized questions for your licensed physician.
              </FadeUp>
            </div>

            <FadeUp delay={0.3} className="lg:col-span-5">
              <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-lavender/70 p-5 sm:p-6 shadow-xs space-y-3">
                <div className="typo-badge text-[11px] font-bold uppercase tracking-wider text-plum/70 border-b border-lavender/40 pb-2 flex items-center justify-between">
                  <span>Core Architectural Principles</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <ul className="space-y-2.5 typo-body-secondary text-xs sm:text-sm text-plum/85 font-medium">
                  <li className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <span>Calming visual design calibrated to lower cognitive tension</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <span>Strict non-diagnostic boundaries grounded in verified references</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <span>Patient-empowered preparation for 15-minute clinical visits</span>
                  </li>
                </ul>
              </div>
            </FadeUp>
          </div>
        </div>

        {/* 3 Core Pillars with Staggered Entrance */}
        <StaggerGroup
          className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-12 items-stretch"
          staggerDelay={0.09}
        >
          {pillars.map((pillar, idx) => (
            <StaggerItem key={pillar.title} className="h-full">
              <InteractiveCard
                title={pillar.title}
                tagline={pillar.tagline}
                badge={pillar.badge}
                description={pillar.description}
                detailText={pillar.detailText}
                keyPoints={pillar.keyPoints}
                icon={pillar.icon}
                iconBg={pillar.iconBg}
                borderColor={pillar.borderColor}
                accent={pillar.accent}
                staggerClass={`stagger-${idx + 1}`}
                footerNote="Human-Centered Digital Design"
              />
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* Highlights Band with Staggered Entrance */}
        <FadeUp delay={0.16} className="mt-12 sm:mt-16">
          <div className="rounded-3xl bg-white/90 border border-lavender/60 p-6 sm:p-8 shadow-sm">
            <StaggerGroup
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left divide-y sm:divide-y-0 sm:divide-x divide-lavender/40"
              staggerDelay={0.07}
            >
              {highlights.map((item) => (
                <StaggerItem
                  key={item.label}
                  className="px-3 pt-3 sm:pt-0 sm:first:pl-0"
                >
                  <div className="font-serif text-lg font-bold text-plum">
                    {item.label}
                  </div>
                  <div className="text-xs text-plum/70 font-medium pt-1">
                    {item.sub}
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </FadeUp>

        {/* Link to Dedicated About Page */}
        <FadeUp delay={0.2} className="mt-8 text-center sm:text-right">
          <Link
            to="/about"
            className="btn-interactive typo-button inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold text-primary-violet hover:underline"
          >
            <span>Learn more about ANAHITHA's vision &amp; philosophy</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </FadeUp>
      </div>
    </section>
  )
}
