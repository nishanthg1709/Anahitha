import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowLeft, AlertTriangle, PhoneCall, Lock, Database, Sparkles, HeartHandshake, Mic } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-soft-lavender text-main-text font-sans flex flex-col justify-between">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-warm-white/95 backdrop-blur-md border-b border-border-subtle px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <Link
          to="/"
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-deep-plum/70 hover:text-deep-plum transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        <a
          href="tel:112"
          className="bg-emergency-red text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow hover:bg-red-700 transition-colors flex items-center space-x-1"
        >
          <PhoneCall className="w-3 h-3 fill-current" />
          <span>Call 112</span>
        </a>
      </header>

      {/* Main Privacy Notice */}
      <main className="max-w-3xl w-full mx-auto p-4 sm:p-8 space-y-6 flex-grow">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-deep-plum text-lavender-accent flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-2xl text-deep-plum">Privacy & Safety Disclosures</h1>
            <p className="text-xs text-secondary-text font-medium">Plain English terms and transparency policy</p>
          </div>
        </div>

        {/* 1. Core Mandatory Disclosures */}
        <div className="bg-warm-white rounded-3xl p-6 sm:p-8 border border-border-standard shadow-sm space-y-6">
          {/* Educational Scope & Non-Clinical Boundaries */}
          <section className="flex items-start space-x-4">
            <div className="w-10 h-10 rounded-xl bg-pale-lilac flex items-center justify-center text-deep-plum shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-primary-violet" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">1. Educational Scope &amp; Non-Clinical Boundaries</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                ANAHITHA is an AI-powered educational wellness companion designed to help organize thoughts about symptoms, explore general health definitions, and plan positive lifestyle habits. It is strictly non-clinical and is not a medical device, physician, therapist, or emergency service.
              </p>
            </div>
          </section>

          {/* Do Not Share Real Health Details */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-emergency-bg flex items-center justify-center text-emergency-red shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">2. Do Not Share Real Personal Health Details</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                Please do not enter real names, government IDs, detailed medical records, or sensitive personal health information into the chat or symptom screener.
              </p>
            </div>
          </section>

          {/* Commercial Advertising vs Operational Service Providers */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-success-bg border border-success/20 flex items-center justify-center text-success shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">3. No Commercial Advertising or Sale of Data</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                We do not sell, rent, monetize, or disclose your personal health inquiries to commercial advertisers, advertising networks, or data brokers. There are no advertising trackers or marketing analytics pixels embedded in ANAHITHA. The absence of advertising trackers does not mean zero third parties: operational data flows strictly to essential cloud providers (Google AI Studio for responses, Firebase for user authentication, and Supabase for database storage).
              </p>
            </div>
          </section>

          {/* Data Storage in Supabase */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-pale-lilac flex items-center justify-center text-deep-plum shrink-0 mt-0.5">
              <Database className="w-5 h-5 text-primary-violet" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">4. Data Stored in Supabase (Logged-in Users Only)</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                For registered and logged-in users, conversation history is stored securely in Supabase with PostgreSQL Row Level Security (RLS). Each user can only read or manage their own records. Guest conversations are never saved or stored in any database.
              </p>
              <p className="text-xs text-secondary-text leading-relaxed pt-1">
                Please note that after choosing "Delete All My Data", your chat history, messages, and profile records are deleted, but your account email and login remain so you can sign back in fresh.
              </p>
            </div>
          </section>

          {/* Free-Tier AI Model Notice */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-deep-plum text-lavender-accent flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">5. Free-Tier AI Service Notice</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                Conversations are processed using free-tier Gemini API endpoints from Google AI Studio. Under Google's standard free-tier terms, submitted prompts may be processed by Google to improve services and models. This is why you must never input real clinical data.
              </p>
            </div>
          </section>

          {/* Emergency Protocols */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-emergency-red text-white flex items-center justify-center shrink-0 mt-0.5">
              <PhoneCall className="w-5 h-5 fill-current" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">6. Not for Medical Emergencies</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                ANAHITHA cannot dispatch emergency personnel or summon ambulances. In India, call <strong>112</strong> immediately for acute symptoms. Outside India, dial your local emergency helpline.
              </p>
            </div>
          </section>

          {/* Voice Input & Speech Services */}
          <section className="flex items-start space-x-4 border-t border-border-subtle pt-5">
            <div className="w-10 h-10 rounded-xl bg-pale-lilac flex items-center justify-center text-deep-plum shrink-0 mt-0.5">
              <Mic className="w-5 h-5 text-primary-violet" />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-base text-deep-plum">7. Browser Voice Recognition & Speech Services</h2>
              <p className="text-xs text-main-text/80 leading-relaxed">
                Browser voice recognition may send your audio to your browser vendor's speech service.
                Voice features use the native Web Speech API built into your browser. If you prefer not to use voice, you can always type your messages.
              </p>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-warm-white border border-border-standard text-xs text-deep-plum">
          <div className="flex items-center space-x-2">
            <HeartHandshake className="w-4 h-4 text-primary-violet" />
            <span>Need to delete your saved history?</span>
          </div>
          <Link to="/settings" className="font-bold underline text-deep-plum hover:text-primary-violet transition-colors">
            Go to Account Settings
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center p-4 text-xs text-secondary-text border-t border-border-subtle">
        <p>ANAHITHA — Healthcare &amp; Wellness AI Companion • Educational Use Only</p>
      </footer>
    </div>
  )
}
