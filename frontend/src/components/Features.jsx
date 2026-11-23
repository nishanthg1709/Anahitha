import {
  MessageSquare,
  Mic,
  BookOpen,
  Clock,
  ShieldCheck,
  PhoneCall,
} from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function Features() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const features = [
    {
      title: 'AI Health Chat',
      badge: 'Conversations',
      description:
        'Ask health-related questions and understand general health information through conversations with Dr. Anahitha.',
      icon: MessageSquare,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Voice Input',
      badge: 'Speech-to-Text',
      description:
        'Speak directly into your microphone to convert your voice into text for effortless messaging.',
      icon: Mic,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Trusted Health Knowledge',
      badge: 'Trusted Sources',
      description:
        'Explore educational health information supported by trusted resources.',
      icon: BookOpen,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Chat History',
      badge: 'Past Sessions',
      description:
        'Return to your previous conversations whenever you need them.',
      icon: Clock,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Privacy',
      badge: 'Data Security',
      description:
        'Understand how your information is handled and how your privacy is protected.',
      icon: ShieldCheck,
      color: 'bg-lavender-light',
      borderColor: 'border-lavender',
    },
    {
      title: 'Emergency Guidance',
      badge: 'Urgent Safety',
      description:
        'Access emergency safety guidance and important emergency information when needed.',
      icon: PhoneCall,
      color: 'bg-blush/60',
      borderColor: 'border-rose/30',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="features"
      className="py-12 sm:py-16 md:py-20 bg-[#FAF8FD] relative scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header: Heading & Description Reveal First */}
        <div className="reveal-group text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2.5">
          <div className="reveal-item inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blush text-plum border border-rose/30 text-xs font-semibold uppercase tracking-wider">
            <span>Capabilities Overview</span>
          </div>
          <h2 className="reveal-item stagger-1 font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-plum tracking-tight">
            How Dr. Anahitha Can Assist You
          </h2>
          <p className="reveal-item reveal-fade stagger-2 text-sm sm:text-base text-plum/75 leading-relaxed">
            Explore clear, supportive features designed to help you organize notes, understand everyday health topics, and access safety guidance.
          </p>
        </div>

        {/* Feature Cards Grid: Six Cards Reveal Sequentially */}
        <div className="reveal-group grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {features.map((feature, idx) => {
            const IconComponent = feature.icon
            const staggerClass = `stagger-${idx + 1}`

            return (
              <div
                key={feature.title}
                className={`reveal-item ${staggerClass} card-interactive group rounded-2xl p-5 sm:p-6 bg-white border ${feature.borderColor} shadow-xs hover:shadow-md flex flex-col justify-between h-full`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl ${feature.color} border ${feature.borderColor} flex items-center justify-center text-plum shadow-inner group-hover:scale-105 transition-transform duration-200`}
                    >
                      <IconComponent className="w-5 h-5 text-plum" />
                    </div>
                    <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-blush text-plum border border-rose/30">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg sm:text-xl font-bold text-plum mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-plum/75 leading-relaxed font-normal">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-lavender/40 text-[11px] font-semibold text-plum/60">
                  <span>Educational &amp; wellness support</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
