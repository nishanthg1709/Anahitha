import {
  MessageSquare,
  Mic,
  BookOpen,
  Clock,
  ShieldCheck,
  ClipboardList,
  Sparkles,
} from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function Features() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const capabilities = [
    {
      title: 'AI Health Conversations',
      badge: 'Multi-Turn Dialogue',
      description:
        'Engage in continuous, empathetic dialogue with Dr. Anahitha to explore everyday health topics, ask symptom questions, and understand general wellness principles.',
      icon: MessageSquare,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Speech-to-Text Voice Input',
      badge: 'Browser Microphone',
      description:
        'Speak your concerns naturally with hands-free browser voice recognition, automatically converting your spoken thoughts into clear conversational messages.',
      icon: Mic,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Verified Medical Knowledge',
      badge: 'Evidence Synthesis',
      description:
        'Access clear, educational health summaries informed by authoritative clinical guidelines and peer-reviewed health references rather than unvetted web sources.',
      icon: BookOpen,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Pre-AI Emergency Screening',
      badge: 'Active Guardrails',
      description:
        'Client-side and backend rule algorithms continuously inspect incoming messages for critical red-flag terms, immediately prioritizing 112 emergency routing.',
      icon: ShieldCheck,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Private Session History',
      badge: 'Data Sovereignty',
      description:
        'Securely revisit your past health discussions whenever you need them. Review previous notes or permanently delete individual chats or your entire account at any time.',
      icon: Clock,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Doctor Visit Preparation',
      badge: 'Patient Empowerment',
      description:
        'Organize your personal health questions, timelines, and symptom notes into structured, prioritized points to make your licensed doctor appointments more productive.',
      icon: ClipboardList,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="capabilities"
      className="py-16 sm:py-24 bg-[#FAF8FD] relative scroll-mt-20 overflow-hidden"
    >
      {/* Anchor alias for backwards compatibility */}
      <span id="features" className="sr-only" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="reveal-group text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="reveal-item inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-plum" />
            <span className="text-xs font-semibold tracking-wide uppercase text-plum">
              Healthcare Capabilities
            </span>
          </div>

          <h2 className="reveal-item stagger-1 font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight">
            How Dr. Anahitha Can Assist You
          </h2>

          <p className="reveal-item reveal-fade stagger-2 text-base sm:text-lg text-plum/75 leading-relaxed font-normal">
            Explore carefully engineered, supportive capabilities designed to assist health discovery, clarify medical concepts, and prepare you for clinical consultations.
          </p>
        </div>

        {/* Feature Cards Grid: Six Cards Reveal Sequentially */}
        <div className="reveal-group grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {capabilities.map((feature, idx) => {
            const IconComponent = feature.icon
            const staggerClass = `stagger-${idx + 1}`

            return (
              <div
                key={feature.title}
                className={`reveal-item ${staggerClass} card-interactive group rounded-3xl p-6 sm:p-7 bg-white border ${feature.borderColor} shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full`}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-2xl ${feature.color} border ${feature.borderColor} flex items-center justify-center text-plum shadow-inner group-hover:scale-105 transition-transform duration-200`}
                    >
                      <IconComponent className="w-6 h-6 text-plum" />
                    </div>
                    <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-[#FAF8FD] border border-lavender/50 text-plum/80">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-plum mb-2.5">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-plum/75 leading-relaxed font-normal">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-lavender/40 text-[11px] font-semibold text-plum/60 flex items-center justify-between">
                  <span>Educational &amp; Supportive</span>
                  <span className="text-rose font-bold">✦</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
