import { motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  BookOpen,
  ClipboardList,
  FileText,
  Sparkles,
  ArrowRight,
} from 'lucide-react'

export const WELCOME_PROMPTS = [
  {
    id: 'symptoms',
    title: 'Understand My Symptoms',
    text: "Help me understand some symptoms I've been experiencing.",
    desc: 'Describe timeline, onset, and sensations without jumping to conclusions.',
    mode: 'symptoms',
    icon: Activity,
    accent: 'bg-lavender/40 text-primary-violet border-lavender',
  },
  {
    id: 'terms',
    title: 'Explain Medical Terms',
    text: 'Can you explain a medical term in simple language?',
    desc: 'Demystify complex clinical terminology and diagnostic jargon.',
    mode: 'info',
    icon: BookOpen,
    accent: 'bg-soft-mint/40 text-mint-text border-soft-mint',
  },
  {
    id: 'visit',
    title: 'Prepare for a Doctor Visit',
    text: 'Help me organize questions for my next doctor appointment.',
    desc: 'Structure your health observations and prioritize questions for your physician.',
    mode: 'guidance',
    icon: ClipboardList,
    accent: 'bg-secondary-bg text-deep-plum border-lavender',
  },
  {
    id: 'labs',
    title: 'Understand Lab Results',
    text: 'Help me understand the terminology in my lab report.',
    desc: 'Educational context on standard reference ranges and biomarker definitions.',
    mode: 'info',
    icon: FileText,
    accent: 'bg-lavender/30 text-primary-violet border-lavender',
  },
]

export default function ChatWelcome({ onSelectPrompt }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className="py-6 sm:py-10 px-2 sm:px-4 max-w-3xl mx-auto space-y-6 sm:space-y-8 text-center select-none">
      {/* Editorial Header */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-3"
      >
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-secondary-bg border border-lavender shadow-2xs">
          <Sparkles className="w-3.5 h-3.5 text-primary-violet" />
          <span className="typo-eyebrow text-[11px] font-bold tracking-wider text-deep-plum uppercase">
            ANAHITHA Healthcare AI Companion
          </span>
        </div>

        <h2 className="typo-hero-heading font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-deep-plum">
          How can I help you today?
        </h2>

        <p className="typo-subheading text-xs sm:text-sm lg:text-base text-text-secondary leading-relaxed max-w-xl mx-auto font-normal">
          Share what&apos;s on your mind. I&apos;ll help you understand health information and prepare for informed conversations with healthcare professionals.
        </p>
      </motion.div>

      {/* 4 Interactive Suggested Prompt Cards */}
      <div className="space-y-2 text-left">
        <span className="text-xs font-semibold text-text-secondary flex items-center space-x-1.5 px-1">
          <Sparkles className="w-3.5 h-3.5 text-primary-violet" />
          <span>Suggested starting points:</span>
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {WELCOME_PROMPTS.map((prompt, idx) => {
            const Icon = prompt.icon
            return (
              <motion.button
                key={prompt.id}
                type="button"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: shouldReduceMotion ? 0 : idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                onClick={() => onSelectPrompt(prompt.text, prompt.mode)}
                className="btn-interactive group p-4 sm:p-4.5 rounded-2xl bg-white border border-lavender hover:border-primary-violet/40 hover:bg-secondary-bg/40 transition-all text-left shadow-xs flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between w-full">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform ${prompt.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-text-secondary/40 group-hover:text-primary-violet group-hover:translate-x-0.5 transition-all" />
                </div>

                <div className="space-y-1">
                  <h3 className="typo-card-heading text-sm font-bold text-deep-plum group-hover:text-primary-violet transition-colors">
                    {prompt.title}
                  </h3>
                  <p className="typo-body-secondary text-xs text-text-secondary leading-relaxed line-clamp-2">
                    &ldquo;{prompt.text}&rdquo;
                  </p>
                </div>
              </motion.button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
