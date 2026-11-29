import { MessageCircle, ShieldCheck, FileText, ArrowRight } from 'lucide-react'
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

export default function HowItWorks() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const steps = [
    {
      stepNumber: '01',
      title: 'Describe Your Symptoms or Inquiry',
      badge: 'Natural Conversation',
      icon: MessageCircle,
      description:
        'Share health questions, describe wellness concerns, or type lab values using natural language or hands-free Speech-to-Text voice dictation.',
      detailText:
        'Type or speak freely in colloquial terms. The conversational interface accommodates emotional nuance, typo tolerance, and multilingual phrasing without intimidating form fields.',
      keyPoints: ['Natural language', 'Voice & text input', 'No account required'],
      note: 'No registration required for initial emergency guidance',
    },
    {
      stepNumber: '02',
      title: 'Safety Triage & Evidence Retrieval',
      badge: 'Pre-AI Verification',
      icon: ShieldCheck,
      description:
        'Client-side and backend rule systems immediately verify that no urgent red-flag symptoms are present. Verified medical reference literature is retrieved to ground the response.',
      detailText:
        'Dual-layer safety checks run in parallel: immediate red-flag emergency detection intercepts acute crises, while vector embeddings retrieve peer-reviewed medical context.',
      keyPoints: ['Dual-layer safety', 'Semantic retrieval', 'Instant 112 routing'],
      note: 'Automatic diversion to 112 for critical emergency symptoms',
    },
    {
      stepNumber: '03',
      title: 'Evidence-Grounded Educational Insights',
      badge: 'Doctor-Ready Guidance',
      icon: FileText,
      description:
        'Receive empathetic explanations, referenced health context, lifestyle considerations, and a prioritized list of clear questions to discuss with your licensed physician.',
      detailText:
        'Synthesized guidance provides clear educational context, suggested self-care questions, and actionable preparation steps to review in person with your doctor.',
      keyPoints: ['Non-prescriptive', 'Doctor consultation prep', 'Transparent sourcing'],
      note: 'Educational guidance only • Zero diagnostic claims',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="py-16 sm:py-24 bg-[#FAF8FD] relative scroll-mt-20 lg:scroll-mt-24 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Masked Reveal & Refined Spacing */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12 sm:mb-16">
          <MaskedReveal delay={0.02}>
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-rose animate-pulse" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider uppercase text-plum">
                Transparent Workflow
              </span>
            </div>
          </MaskedReveal>

          <MaskedHeading
            as="h2"
            delay={0.06}
            stagger={0.1}
            className="typo-section-heading font-sans text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight leading-[1.15]"
            lines={['How ANAHITHA Works']}
          />

          <FadeUp delay={0.16} as="p" className="typo-subheading text-base sm:text-lg text-plum/85 leading-relaxed font-normal">
            A three-step clinical communication pipeline engineered around patient safety, medical evidence retrieval, and non-diagnostic educational clarity.
          </FadeUp>
        </div>

        {/* 3 Step Flow with Staggered Entrance */}
        <StaggerGroup
          className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-4 items-stretch"
          staggerDelay={0.1}
        >
          {steps.map((step, idx) => (
            <StaggerItem key={step.stepNumber} className="h-full">
              <InteractiveCard
                stepNumber={step.stepNumber}
                title={step.title}
                badge={step.badge}
                icon={step.icon}
                description={step.description}
                detailText={step.detailText}
                keyPoints={step.keyPoints}
                footerNote={step.note}
                staggerClass={`stagger-${idx + 1}`}
                accent="bg-white"
              />
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* Action Prompt */}
        <FadeUp delay={0.2} className="text-center pt-12 sm:pt-16 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/chat"
            className="btn-interactive typo-button inline-flex items-center space-x-2.5 px-8 py-3.5 rounded-full bg-plum text-white font-semibold text-sm shadow-md shadow-plum/20 hover:bg-plum/90 hover:shadow-lg transition-all duration-200 group"
          >
            <span>Experience Dr. Anahitha</span>
            <ArrowRight className="w-4 h-4 text-rose transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <Link
            to="/how-it-works"
            className="btn-interactive typo-button inline-flex items-center space-x-2 px-6 py-3.5 rounded-full bg-white border border-lavender text-plum font-semibold text-sm hover:bg-lavender-light/40 transition-all shadow-xs"
          >
            <span>Explore Detailed 3-Step Process</span>
            <ArrowRight className="w-4 h-4 text-plum" />
          </Link>
        </FadeUp>
      </div>
    </section>
  )
}
