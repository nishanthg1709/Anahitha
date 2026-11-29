import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageSquare,
  Sparkles,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
  Activity,
  BookOpen,
  Compass,
  Heart,
  Mic,
  FileText,
  Lock,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Features from '../components/Features'
import EmergencyModal from '../components/EmergencyModal'

export default function FeaturesPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  const consultationModes = [
    {
      id: 'chat',
      title: '24/7 General Chat',
      badge: 'Continuous Dialogue',
      icon: MessageSquare,
      desc: 'Open-ended, empathetic conversation to explore everyday health questions, clarify physiological concepts, and discuss general wellness.',
      highlights: ['Multi-turn memory', 'Accessible analogies', 'Calming tone'],
    },
    {
      id: 'symptoms',
      title: 'Understand Symptoms',
      badge: 'Timeline Discovery',
      icon: Activity,
      desc: 'Structured symptom mapping to record onset duration, severity patterns, and bodily sensations without leaping to alarmist conclusions.',
      highlights: ['Symptom onset tracking', 'Severity mapping', 'Non-alarmist framing'],
    },
    {
      id: 'info',
      title: 'Health Information',
      badge: 'Clinical Literacy',
      icon: BookOpen,
      desc: 'Educational demystification of clinical terminology, anatomical functions, and lab report concepts grounded in medical literature.',
      highlights: ['Plain-language explanations', 'Source citations', 'Anatomy insights'],
    },
    {
      id: 'guidance',
      title: 'Personalized Guidance',
      badge: 'Practical Habits',
      icon: Compass,
      desc: 'Actionable everyday health guidance, preventive self-care principles, and tailored lifestyle suggestions to support your well-being.',
      highlights: ['Daily wellness routines', 'Practical steps', 'Preventive care'],
    },
    {
      id: 'wellness',
      title: 'Lifestyle & Wellness',
      badge: 'Holistic Health',
      icon: Heart,
      desc: 'Evidence-informed strategies for sleep hygiene, stress regulation, balanced hydration, and sustainable physical activity habits.',
      highlights: ['Sleep hygiene', 'Stress management', 'Hydration habits'],
    },
  ]

  const technicalCapabilities = [
    {
      title: 'Web Speech API Voice Input',
      icon: Mic,
      desc: 'Hands-free voice dictation powered by the browser Web Speech API (in compatible browsers). Converts spoken input into text directly in the chat box for you to review before sending.',
      tag: 'Browser Native',
    },
    {
      title: 'Evidence Citations & Sources',
      icon: FileText,
      desc: 'Clinical responses synthesize curated medical references from MedlinePlus (U.S. National Library of Medicine / NIH). Responses provide clickable external citation pills to the source article.',
      tag: 'Literature Grounded',
    },
    {
      title: 'Pre-AI Red-Flag Screening',
      icon: ShieldCheck,
      desc: 'Deterministic client-side and backend regex algorithms inspect every inquiry before AI processing, immediately diverting acute emergencies to 112.',
      tag: 'Deterministic Safety',
    },
    {
      title: 'Data Control & Service Providers',
      icon: Lock,
      desc: 'No advertising trackers or data monetization. In-flight prompts are processed by Google AI Studio (Gemini API) to generate replies. Signed-in chats are stored in Supabase with one-click data wiping in Settings; guest sessions are never stored on any database.',
      tag: 'Full Privacy Control',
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
              <MessageSquare className="w-4 h-4 text-primary-violet" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider text-deep-plum uppercase">
                Core Capabilities &amp; Healthcare Tools
              </span>
            </div>

            <h1 className="typo-hero-heading font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-deep-plum leading-tight">
              Clinical Healthcare Assistance Tools
            </h1>

            <p className="typo-subheading text-base sm:text-lg lg:text-xl text-text-secondary leading-relaxed font-normal max-w-2xl mx-auto">
              Multi-turn dialogue, Speech-to-Text browser voice recognition, verified medical literature sourcing, and structured doctor visit prep designed for patient empowerment.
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
                to="/how-it-works"
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-5 py-3 rounded-full bg-white border border-lavender text-deep-plum font-semibold text-sm hover:bg-secondary-bg transition-all shadow-2xs"
              >
                <Sparkles className="w-4 h-4 text-primary-violet" />
                <span>See How It Works</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 5 Consultation Modes Grid */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-white border-b border-lavender/50">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                Tailored Consultations
              </span>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                5 Distinct Clinical Consultation Modes
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed">
                ANAHITHA tailors conversational context to your specific health discovery goal. Switch modes seamlessly during any active session.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {consultationModes.map((mode) => {
                const IconComponent = mode.icon
                return (
                  <div
                    key={mode.id}
                    className="p-6 rounded-3xl bg-primary-bg border border-lavender/70 shadow-xs flex flex-col justify-between space-y-4 hover:border-primary-violet/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-11 h-11 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-secondary-bg text-deep-plum border border-lavender/70">
                          {mode.badge}
                        </span>
                      </div>
                      <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                        {mode.title}
                      </h3>
                      <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                        {mode.desc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-lavender/40">
                      <ul className="space-y-1 text-xs text-text-secondary">
                        {mode.highlights.map((item) => (
                          <li key={item} className="flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-violet" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Core Capabilities Section */}
        <Features />

        {/* Technical Deep Dive: Verified Capabilities */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-white border-t border-lavender/50">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                Under the Hood
              </span>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                Verified Technical Implementations
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed">
                Every feature described here exists directly in our client application and API architecture. We never make speculative capability claims.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {technicalCapabilities.map((tech) => {
                const IconComponent = tech.icon
                return (
                  <div
                    key={tech.title}
                    className="p-6 rounded-3xl bg-primary-bg border border-lavender/70 shadow-xs space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-primary-violet">
                        {tech.tag}
                      </span>
                      <h3 className="typo-card-heading text-base font-bold text-deep-plum">
                        {tech.title}
                      </h3>
                      <p className="typo-body-secondary text-xs text-text-secondary leading-relaxed">
                        {tech.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Capability Boundaries Callout */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-secondary-bg/40 border-t border-lavender/50">
          <div className="max-w-4xl mx-auto rounded-3xl bg-white border border-lavender p-6 sm:p-8 lg:p-10 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-secondary-bg border border-lavender flex items-center justify-center mx-auto text-primary-violet">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="typo-card-heading text-xl sm:text-2xl font-bold text-deep-plum">
              Built on Evidence, Grounded in Humility
            </h2>
            <p className="typo-body text-sm sm:text-base text-text-secondary max-w-2xl mx-auto leading-relaxed">
              Every capability is engineered within strict clinical guardrails. Dr. Anahitha provides educational health literacy and symptom timeline organization — she never generates clinical diagnoses, evaluates diagnostic lab panels, or recommends pharmaceuticals.
            </p>
            <div className="pt-2">
              <Link
                to="/safety"
                className="btn-interactive typo-button inline-flex items-center space-x-2 text-xs font-semibold text-primary-violet hover:underline"
              >
                <span>Read our full Safety &amp; Clinical Guardrails</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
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
