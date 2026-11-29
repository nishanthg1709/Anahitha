import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  HeartHandshake,
  Sparkles,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  FileQuestion,
  Clock,
  SearchX,
  Stethoscope,
  BookOpen,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AboutSection from '../components/AboutSection'
import ManifestoSection from '../components/ManifestoSection'
import EmergencyModal from '../components/EmergencyModal'

export default function AboutPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  const healthcareProblems = [
    {
      title: 'Dense Medical Jargon',
      icon: FileQuestion,
      desc: 'Patients encounter impenetrable diagnostic terminology and clinical lab abbreviations that induce fear rather than understanding.',
      solution: 'Translates physiological terms into clear, empathetic, everyday language.',
    },
    {
      title: 'Brief 15-Minute Visits',
      icon: Clock,
      desc: 'Overwhelmed clinicians face strict time limits per visit, often leaving patients rushed and unable to articulate their full symptom timeline.',
      solution: 'Helps structure your questions and timeline before stepping into the exam room.',
    },
    {
      title: 'Unvetted Search Anxiety',
      icon: SearchX,
      desc: 'Generic search engine queries frequently escalate minor sensations into catastrophic worst-case diagnoses, fueling health anxiety.',
      solution: 'Grounds every discussion in vetted medical literature and non-diagnostic balance.',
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
              <HeartHandshake className="w-4 h-4 text-primary-violet" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider text-deep-plum uppercase">
                Clinical Identity &amp; Educational Mission
              </span>
            </div>

            <h1 className="typo-hero-heading font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-deep-plum leading-tight">
              A Compassionate Companion for Health Discovery
            </h1>

            <p className="typo-subheading text-base sm:text-lg lg:text-xl text-text-secondary leading-relaxed font-normal max-w-2xl mx-auto">
              Learn how Dr. Anahitha bridges medical complexity into empathetic, non-diagnostic educational guidance — helping you understand your body and prepare for doctor visits with clarity.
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
                <span>Review Safety Guardrails</span>
              </Link>
            </div>
          </div>
        </section>

        {/* The Healthcare Challenge We Address */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 border-b border-lavender/50 bg-white">
          <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                The Healthcare Problem
              </span>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                Why Healthcare Communication Needs a Bridge
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed">
                Modern healthcare is technologically advanced, yet the patient experience is often hindered by systemic bottlenecks, medical jargon, and anxiety.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {healthcareProblems.map((prob) => {
                const IconComponent = prob.icon
                return (
                  <div
                    key={prob.title}
                    className="p-6 sm:p-7 rounded-3xl bg-primary-bg border border-lavender/80 shadow-xs space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                        {prob.title}
                      </h3>
                      <p className="typo-body-secondary text-sm text-text-secondary leading-relaxed">
                        {prob.desc}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white border border-lavender/60 text-xs text-deep-plum space-y-1">
                      <strong className="block text-primary-violet font-semibold">How ANAHITHA helps:</strong>
                      <p className="text-text-secondary leading-relaxed">{prob.solution}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Responsible AI Philosophy */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-secondary-bg/30 border-b border-lavender/40">
          <div className="max-w-5xl mx-auto rounded-3xl bg-white border border-lavender p-8 sm:p-10 lg:p-12 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-lavender/60 pb-6">
              <div>
                <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                  Ethical Framework
                </span>
                <h2 className="typo-section-heading font-serif text-2xl sm:text-3xl font-bold text-deep-plum mt-1">
                  Our Responsible AI Philosophy
                </h2>
              </div>
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-soft-mint text-mint-text border border-soft-mint font-semibold text-xs shrink-0 self-start sm:self-auto">
                <ShieldCheck className="w-4 h-4" />
                <span>Clinical Humility First</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-deep-plum font-bold text-sm">
                  <Stethoscope className="w-4 h-4 text-primary-violet" />
                  <h4>Complement, Never Replace</h4>
                </div>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  We exist to empower patients with knowledge and preparation. Clinical diagnosis and treatment decisions belong solely to licensed physicians.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-deep-plum font-bold text-sm">
                  <BookOpen className="w-4 h-4 text-primary-violet" />
                  <h4>Evidence Over Hallucination</h4>
                </div>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Every response is grounded in authoritative health references from MedlinePlus (National Library of Medicine) and clinical guidelines. If medical guidance is inconclusive, we state it transparently.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-deep-plum font-bold text-sm">
                  <HeartHandshake className="w-4 h-4 text-primary-violet" />
                  <h4>No Advertising Commercialization</h4>
                </div>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  We never sell, rent, or share personal inquiries with commercial advertisers or data brokers. Data flows strictly to essential operational infrastructure (Google AI Studio for responses, Firebase for auth, Supabase for saved user chats).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Architecture & Pillars */}
        <AboutSection />

        {/* Clinical Manifesto Highlights */}
        <ManifestoSection />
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
