import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert, ShieldCheck, MessageCircle, ArrowRight, Lock, PhoneCall, Sparkles } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SafetyTrust from '../components/SafetyTrust'
import FaqSection from '../components/FaqSection'
import EmergencyModal from '../components/EmergencyModal'

export default function SafetyPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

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
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-red-50 text-emergency-red border border-emergency-red/20 shadow-2xs">
              <ShieldAlert className="w-4 h-4 text-emergency-red" />
              <span className="typo-eyebrow text-xs font-bold tracking-wider text-emergency-red uppercase">
                Clinical Boundaries &amp; Ethical Guardrails
              </span>
            </div>

            <h1 className="typo-hero-heading font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-deep-plum leading-tight">
              Safety, Ethics &amp; Clinical Guardrails
            </h1>

            <p className="typo-subheading text-base sm:text-lg lg:text-xl text-text-secondary leading-relaxed font-normal max-w-2xl mx-auto">
              Clear, honest clinical boundaries. Instant pre-AI emergency screening. Zero commercial monetization of personal health inquiries.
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
              <button
                type="button"
                onClick={handleOpenEmergency}
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-5 py-3 rounded-full bg-emergency-red text-white font-semibold text-sm hover:bg-red-700 transition-all shadow-xs"
              >
                <PhoneCall className="w-4 h-4 fill-current" />
                <span>Emergency Protocol (112)</span>
              </button>
            </div>
          </div>
        </section>

        {/* Safety & Trust Boundaries Component */}
        <SafetyTrust />

        {/* Deep Dive: Boundaries, Privacy & Protocol */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-white border-y border-lavender/50">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                Ethical Safeguards
              </span>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                Core Clinical Boundaries &amp; Data Safeguards
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed">
                Trust in digital health requires radical transparency. Here is our unwavering operational contract with every user.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              <div className="p-7 rounded-3xl bg-primary-bg border border-lavender shadow-xs space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                  Strict Non-Diagnostic Scope
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Dr. Anahitha will never formulate a medical diagnosis, interpret complex radiology/lab tests, or recommend medication dosages. All conversations remain educational and supportive.
                </p>
                <div className="pt-2 text-xs font-semibold text-deep-plum border-t border-lavender/60">
                  Always consult a licensed physician for clinical decisions.
                </div>
              </div>

              <div className="p-7 rounded-3xl bg-primary-bg border border-lavender shadow-xs space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                  Zero Data Commercialization
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Your health inquiries are never sold, rented, or shared with commercial advertisers or data brokers. Data in transit is protected via encrypted HTTPS in production, and saved conversation data can be deleted at any time in Settings.
                </p>
                <div className="pt-2 text-xs font-semibold text-deep-plum border-t border-lavender/60">
                  No advertising trackers or data monetization.
                </div>
              </div>

              <div className="p-7 rounded-3xl bg-primary-bg border border-lavender shadow-xs space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white border border-lavender flex items-center justify-center text-emergency-red shadow-2xs">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                  Zero-Latency Emergency Routing
                </h3>
                <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                  Deterministic regex screening actively intercepts acute cardiac symptoms, stroke indicators, severe trauma, or acute breathing distress, immediately directing users to dial 112.
                </p>
                <div className="pt-2 text-xs font-semibold text-emergency-red border-t border-emergency-red/20">
                  Pre-AI screening runs deterministically before AI calls.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Data Flows & Privacy Architecture */}
        <section className="py-14 sm:py-18 px-4 sm:px-6 lg:px-8 bg-secondary-bg/30 border-b border-lavender/50">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="typo-eyebrow text-xs font-semibold text-primary-violet tracking-wider uppercase">
                Privacy Architecture &amp; Data Flows
              </span>
              <h2 className="typo-section-heading font-serif text-3xl sm:text-4xl font-bold text-deep-plum">
                How Your Data Is Handled — Plain English Disclosure
              </h2>
              <p className="typo-subheading text-base text-text-secondary leading-relaxed max-w-3xl mx-auto">
                We believe in total transparency regarding where data goes. The absence of advertising trackers does not mean zero third parties; here is the exact breakdown of how your inquiries are handled.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {/* Card 1: Advertising & Commercialization */}
              <div className="p-7 rounded-3xl bg-white border border-lavender shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    No Advertising or Sale of Data
                  </span>
                  <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                    Zero Commercial Data Monetization
                  </h3>
                  <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                    We do <strong>not</strong> sell, rent, monetize, or disclose your personal health conversations to commercial advertisers, advertising networks, or data brokers. There are no advertising trackers or marketing analytics pixels embedded in ANAHITHA.
                  </p>
                </div>
                <div className="pt-3 border-t border-lavender/50 text-xs text-text-secondary font-medium">
                  Your health exploration is strictly private from ad tech ecosystems.
                </div>
              </div>

              {/* Card 2: Operational Infrastructure & AI Processing */}
              <div className="p-7 rounded-3xl bg-white border border-lavender shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-primary-violet bg-secondary-bg px-2.5 py-1 rounded-full border border-lavender">
                    Operational AI &amp; Auth Processing
                  </span>
                  <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                    Cloud Services &amp; AI Providers
                  </h3>
                  <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                    To deliver answers, in-flight message prompts are transmitted over encrypted HTTPS in production to <strong>Google AI Studio (Gemini API)</strong>. User authentication is managed by <strong>Firebase Authentication (Google)</strong>. Under Google free-tier terms, submitted prompts may be processed by Google to improve models.
                  </p>
                </div>
                <div className="pt-3 border-t border-lavender/50 text-xs text-text-secondary font-medium">
                  Please never enter real names, government IDs, or confidential medical records.
                </div>
              </div>

              {/* Card 3: Authenticated Conversation Storage */}
              <div className="p-7 rounded-3xl bg-white border border-lavender shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                    <Lock className="w-5 h-5" />
                  </div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-primary-violet bg-secondary-bg px-2.5 py-1 rounded-full border border-lavender">
                    Authenticated Account History
                  </span>
                  <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                    Supabase PostgreSQL Storage &amp; Deletion
                  </h3>
                  <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                    For signed-in users, conversations are stored in a dedicated PostgreSQL database hosted on <strong>Supabase</strong>, isolated strictly to your account user ID. You maintain full sovereignty: delete individual conversations or perform a one-click wipe of all saved records in <strong>Settings</strong>.
                  </p>
                </div>
                <div className="pt-3 border-t border-lavender/50 text-xs text-text-secondary font-medium">
                  One-click data wiping removes database rows while keeping your login intact.
                </div>
              </div>

              {/* Card 4: Guest Conversation Handling */}
              <div className="p-7 rounded-3xl bg-white border border-lavender shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-secondary-bg border border-lavender flex items-center justify-center text-deep-plum shadow-2xs">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-deep-plum bg-secondary-bg px-2.5 py-1 rounded-full border border-lavender">
                    Guest Sessions
                  </span>
                  <h3 className="typo-card-heading text-lg font-bold text-deep-plum">
                    Ephemeral Guest Conversation Handling
                  </h3>
                  <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed">
                    When you use ANAHITHA without signing in, conversations are purely ephemeral. <strong>Zero database rows</strong> or chat records are written to any database by ANAHITHA. Messages exist in browser memory during your session, although in-flight prompts are still processed by the AI provider to generate replies.
                  </p>
                </div>
                <div className="pt-3 border-t border-lavender/50 text-xs text-text-secondary font-medium">
                  Closing your browser tab discards local guest session state immediately.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Direct Emergency Access Banner */}
        <section className="py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto rounded-3xl bg-red-50 border-2 border-emergency-red/30 p-6 sm:p-8 text-center space-y-3 shadow-sm">
            <div className="inline-flex items-center space-x-2 text-emergency-red font-bold text-xs uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 fill-current" />
              <span>Immediate Medical Attention Notice</span>
            </div>
            <h2 className="typo-section-heading text-xl sm:text-2xl font-bold text-deep-plum">
              Experiencing a Life-Threatening Emergency?
            </h2>
            <p className="typo-body text-xs sm:text-sm text-text-secondary max-w-xl mx-auto leading-relaxed">
              If you or someone around you has severe chest pain, sudden numbness, uncontrolled bleeding, or shortness of breath, please dial <strong>112</strong> immediately. ANAHITHA cannot dispatch emergency personnel.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href="tel:112"
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-6 py-2.5 rounded-full bg-emergency-red text-white font-bold text-xs shadow hover:bg-red-700"
              >
                <PhoneCall className="w-3.5 h-3.5 fill-current" />
                <span>Call 112 (Emergency)</span>
              </a>
              <Link
                to="/emergency"
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-white border border-emergency-red/40 text-emergency-red font-bold text-xs hover:bg-red-50"
              >
                <span>First-Aid Guides</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Relevant FAQs on Safety and Privacy */}
        <FaqSection />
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
