import { Link } from 'react-router-dom'
import {
  ShieldAlert,
  ShieldCheck,
  PhoneCall,
  Sparkles,
  Lock,
  HeartHandshake,
  X,
  ExternalLink,
} from 'lucide-react'

export default function ChatGuidanceSidebar({
  isOpen,
  onClose,
  onOpenEmergencyModal,
}) {
  if (!isOpen) return null

  return (
    <aside
      aria-label="Healthcare Guidance and Safety Panel"
      className="flex flex-col w-72 xl:w-80 shrink-0 pointer-events-auto bg-white/95 backdrop-blur-md border-l border-lavender/60 shadow-xs h-full overflow-y-auto select-none"
    >
      {/* Guidance Header */}
      <div className="p-4 border-b border-lavender/50 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-secondary-bg border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <div>
            <h3 className="typo-card-heading text-sm font-bold text-deep-plum">
              Healthcare Guidance
            </h3>
            <span className="text-[10px] text-text-secondary">Clinical boundaries &amp; safety</span>
          </div>
        </div>

        {/* Close Button (especially for mobile or user collapse) */}
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
          aria-label="Close guidance panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 text-left">
        {/* 1. Consultation Guidance */}
        <section className="p-4 rounded-2xl bg-primary-bg border border-lavender shadow-2xs space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-deep-plum">
            <Sparkles className="w-3.5 h-3.5 text-primary-violet" />
            <span>Consultation Guidance</span>
          </div>
          <p className="typo-body-secondary text-xs text-text-secondary leading-relaxed">
            ANAHITHA helps clarify medical concepts, map symptom timelines, and prepare structured questions for your doctor. Describe your sensations, onset, and duration clearly.
          </p>
        </section>

        {/* 2. Safety Boundaries */}
        <section className="p-4 rounded-2xl bg-primary-bg border border-lavender shadow-2xs space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-deep-plum">
            <ShieldCheck className="w-3.5 h-3.5 text-primary-violet" />
            <span>Safety Boundaries</span>
          </div>
          <p className="typo-body-secondary text-xs text-text-secondary leading-relaxed">
            Dr. Anahitha is an educational AI companion, not a licensed doctor. She cannot formulate diagnoses, evaluate blood work definitively, or prescribe medication dosages.
          </p>
          <div className="pt-1 text-[11px] font-semibold text-deep-plum border-t border-lavender/50">
            Always consult a licensed physician for clinical decisions.
          </div>
        </section>

        {/* 3. Privacy & Data Handling */}
        <section className="p-4 rounded-2xl bg-primary-bg border border-lavender shadow-2xs space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-deep-plum">
            <Lock className="w-3.5 h-3.5 text-primary-violet" />
            <span>Privacy &amp; Data Flows</span>
          </div>
          <p className="typo-body-secondary text-xs text-text-secondary leading-relaxed">
            No advertising trackers or commercial data sales. Prompts are processed by Google AI Studio (Gemini). Signed-in chats are stored in Supabase with one-click wipe in Settings; guest sessions store zero database rows.
          </p>
          <div className="pt-1 text-[11px] text-text-secondary italic">
            Please never input real names, government IDs, or sensitive medical records.
          </div>
        </section>

        {/* 4. Emergency Help */}
        <section className="p-4 rounded-2xl bg-red-50 border border-emergency-red/30 shadow-2xs space-y-2.5">
          <div className="flex items-center space-x-2 text-xs font-bold text-emergency-red uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5 fill-current" />
            <span>Emergency Protocol</span>
          </div>
          <p className="typo-body-secondary text-xs text-deep-plum leading-relaxed font-medium">
            If you or someone around you has severe chest pain, sudden numbness, uncontrolled bleeding, or shortness of breath, please dial <strong>112</strong> immediately.
          </p>
          <div className="pt-1 flex flex-col gap-2">
            <a
              href="tel:112"
              className="btn-interactive inline-flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-emergency-red text-white text-xs font-bold shadow-xs hover:bg-red-700 transition-colors"
            >
              <PhoneCall className="w-3 h-3 fill-current" />
              <span>Call 112 (Emergency)</span>
            </a>
            <div className="flex items-center space-x-2">
              <Link
                to="/emergency"
                className="btn-interactive flex-1 text-center px-2 py-1.5 rounded-lg border border-emergency-red/30 bg-white text-emergency-red text-xs font-semibold hover:bg-red-50 transition-colors"
              >
                First-Aid Guides
              </Link>
              {onOpenEmergencyModal && (
                <button
                  type="button"
                  onClick={onOpenEmergencyModal}
                  className="btn-interactive px-2 py-1.5 rounded-lg border border-lavender bg-white text-deep-plum text-xs font-semibold hover:bg-secondary-bg transition-colors"
                >
                  Protocols
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </aside>
  )
}
