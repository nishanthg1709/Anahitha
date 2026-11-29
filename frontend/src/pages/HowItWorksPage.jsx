import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Sparkles,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  PhoneCall,
  Cpu,
  Layers,
  HeartPulse,
  Database,
  CheckCircle,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import HowItWorks from '../components/HowItWorks'
import EmergencyModal from '../components/EmergencyModal'

export default function HowItWorksPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  const dualLayerStages = [
    {
      title: 'Layer 1: Deterministic Rule Safety Guard',
      timing: '< 5ms Latency • Client & Edge',
      icon: ShieldCheck,
      badge: 'Zero-Tolerance Screening',
      desc: 'Before any language model receives your input, rigorous regular expression and keyword heuristic filters analyze the text for acute red-flag conditions.',
      checks: [
        'Acute chest pain, pressure, or radiating arm pain',
        'Sudden facial droop, arm weakness, or speech difficulty',
        'Severe sudden shortness of breath or anaphylaxis signs',
        'Uncontrolled traumatic bleeding or acute psychiatric crises',
      ],
      outcome: 'If detected: immediate red diversion screen with one-touch 112 dialing.',
    },
    {
      title: 'Layer 2: Grounded Clinical Retrieval & Synthesis',
      timing: 'Model Inference • Evidence Grounded',
      icon: Database,
      badge: 'Literature Synthesis',
      desc: 'For safe, non-emergency inquiries, semantic embeddings match your questions against curated, authoritative health references from MedlinePlus (U.S. National Library of Medicine / NIH).',
      checks: [
        'Retrieves verified literature abstracts and domain sources',
        'Synthesizes multi-source consensus into plain language',
        'Applies strict negative constraints: no diagnosis, no dosage',
        'Generates prioritized questions for your licensed physician',
      ],
      outcome: 'Result: transparent educational summary with clickable source citations.',
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-primary-bg text-text-main font-sans selection:bg-lavender selection:text-deep-plum overflow-x-clip relative">
      {/* 2D Ambient Background Tint */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-[15%] -left-[10%] w-[55vw] h-[55vw] rounded-full bg-lavender/25 blur-3xl" />
        <div className="absolute top-[40%] -right-[15%] w-[45vw] h-[45vw] rounded-full bg-secondary-bg/50 blur-3xl" />
      </div>

      {/* Shared Navigation */}
      <Navbar onOpenEmergency={handleOpenEmergency} />

      <main className="flex-grow relative z-10">
        {/* Dedicated Page Hero Header */}
        <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 lg:px-8 border-b border-lavender/40 bg-gradient-to-b from-white to-primary-bg">
          <div className="max-w-4xl mx-auto text-center space-y-4 sm:space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-secondary-bg border border-lavender shadow-2xs">
              <FileText className="w-4 h-4 text-primary-violet" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider text-deep-plum uppercase">
                Transparent Clinical Pipeline
              </span>
            </div>

            <h1 className="typo-hero-heading font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-deep-plum leading-tight">
              How ANAHITHA Works
            </h1>

            <p className="typo-subheading text-base sm:text-lg lg:text-xl text-text-secondary leading-relaxed font-normal max-w-2xl mx-auto">
              From natural conversation to dual-layer safety triage, evidence retrieval from trusted medical references, and structured preparation for doctor visits.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/chat"
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-6 py-3 rounded-full bg-primary-violet text-white font-semibold text-sm shadow-xs hover:bg-primary-violet/90 transition-all"
              >
                <MessageCircle className="w-4 h-4 text-white" />
                <span>Start Health Chat</span>
                <ArrowRight className="w-4 h-4 text-white/80" />
              </Link>
              <Link
                to="/safety"
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-5 py-3 rounded-full bg-white border border-lavender text-deep-plum font-semibold text-sm hover:bg-secondary-bg transition-all shadow-2xs"
              >
                <ShieldCheck className="w-4 h-4 text-primary-violet" />
                <span>Review Safety Screening</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 3-Step Process Component */}
        <HowItWorks />

        {/* Dual-Layer Triage Deep Dive */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-white border-y border-lavender/50">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-secondary-bg text-deep-plum text-xs font-semibold uppercase tracking-wider border border-lavender/70">
                <Layers className="w-3.5 h-3.5 text-primary-violet" />
                <span>Dual-Layer Safety Architecture</span>
              </div>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                Why Safety Rules Precede Language Models
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed">
                Generative AI models are fundamentally probabilistic. In acute clinical scenarios, probabilistic answers carry risk. We engineered deterministic safety rules that evaluate queries before any LLM execution.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {dualLayerStages.map((layer) => {
                const IconComponent = layer.icon
                return (
                  <div
                    key={layer.title}
                    className="p-7 sm:p-8 rounded-3xl bg-primary-bg border border-lavender shadow-xs space-y-6 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                          <IconComponent className="w-6 h-6" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white text-deep-plum border border-lavender shadow-2xs">
                          {layer.timing}
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-primary-violet">
                          {layer.badge}
                        </span>
                        <h3 className="typo-card-heading text-xl font-bold text-deep-plum mt-1">
                          {layer.title}
                        </h3>
                      </div>

                      <p className="typo-body-secondary text-sm text-text-secondary leading-relaxed">
                        {layer.desc}
                      </p>

                      <div className="space-y-2 pt-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-deep-plum">
                          Active Verifications:
                        </h4>
                        <ul className="space-y-2 text-xs text-text-secondary">
                          {layer.checks.map((check) => (
                            <li key={check} className="flex items-start space-x-2">
                              <CheckCircle className="w-3.5 h-3.5 text-primary-violet shrink-0 mt-0.5" />
                              <span>{check}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-lavender/80 text-xs font-medium text-deep-plum shadow-2xs">
                      {layer.outcome}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Clinical Transparency Highlights */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-secondary-bg/40">
          <div className="max-w-5xl mx-auto">
            <div className="text-center space-y-3 mb-8 sm:mb-12">
              <span className="typo-eyebrow text-xs font-semibold text-deep-plum tracking-wider uppercase">
                Under the Hood
              </span>
              <h2 className="typo-section-heading text-2xl sm:text-3xl font-bold text-deep-plum">
                Architectural Transparency &amp; Safety Checks
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-3xl bg-white border border-lavender shadow-sm space-y-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet font-bold text-sm">
                  01
                </div>
                <h3 className="typo-card-heading text-base font-bold text-deep-plum">
                  Pre-AI Rule Triage
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Every user message is evaluated client-side and server-side by deterministic safety rules before touching any language model.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-lavender shadow-sm space-y-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet font-bold text-sm">
                  02
                </div>
                <h3 className="typo-card-heading text-base font-bold text-deep-plum">
                  Evidence Retrieval
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Semantic embeddings match queries against curated medical references from MedlinePlus (National Library of Medicine / NIH).
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-lavender shadow-sm space-y-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet font-bold text-sm">
                  03
                </div>
                <h3 className="typo-card-heading text-base font-bold text-deep-plum">
                  Doctor Visit Preparation &amp; Briefing
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Organizes health timelines, symptom durations, and prioritized questions into a clear conversational briefing format for your licensed physician.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Shared Footer */}
      <Footer onOpenEmergency={handleOpenEmergency} />

      {/* Emergency Modal */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergency}
      />
    </div>
  )
}
