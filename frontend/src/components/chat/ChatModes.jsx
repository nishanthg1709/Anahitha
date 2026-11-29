import { motion, useReducedMotion } from 'framer-motion'
import {
  MessageSquare,
  Activity,
  BookOpen,
  CalendarCheck,
  Smile,
} from 'lucide-react'

export const MODES = [
  {
    id: 'chat',
    label: '24/7 Chat',
    icon: MessageSquare,
    desc: 'Empathetic listening and health dialogue',
  },
  {
    id: 'symptoms',
    label: 'Understand Symptoms',
    icon: Activity,
    desc: 'Organize symptom notes for your doctor',
  },
  {
    id: 'info',
    label: 'Health Information',
    icon: BookOpen,
    desc: 'Plain English medical definitions',
  },
  {
    id: 'guidance',
    label: 'Personalized Guidance',
    icon: CalendarCheck,
    desc: 'Daily habits and non-clinical guidance',
  },
  {
    id: 'wellness',
    label: 'Lifestyle & Wellness',
    icon: Smile,
    desc: 'Sleep, gentle movement, and stress support',
  },
]

export default function ChatModes({ activeMode, onSelectMode }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <nav
      aria-label="Conversation modes"
      className="bg-primary-bg/95 border-b border-lavender/50 px-3 sm:px-4 py-2 overflow-x-auto shrink-0 select-none scrollbar-none"
    >
      <div className="flex items-center space-x-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary/60 shrink-0 mr-1 hidden sm:inline">
          Focus:
        </span>
        {MODES.map((mode) => {
          const Icon = mode.icon
          const isActive = activeMode === mode.id

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              aria-label={`Switch to ${mode.label} mode`}
              className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-violet btn-interactive ${
                isActive
                  ? 'text-white shadow-xs'
                  : 'bg-white text-text-secondary hover:text-text-main border border-lavender/80 hover:bg-secondary-bg/60'
              }`}
              aria-pressed={isActive}
            >
              {isActive && (
                <motion.span
                  layoutId={shouldReduceMotion ? undefined : 'activeModePill'}
                  className="absolute inset-0 bg-primary-violet rounded-full ring-2 ring-primary-violet/20 -z-10"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                />
              )}
              <Icon
                className={`w-3.5 h-3.5 relative z-10 ${
                  isActive ? 'text-white' : 'text-primary-violet'
                }`}
              />
              <span className="relative z-10">{mode.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
