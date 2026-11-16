import { motion, useReducedMotion } from 'framer-motion'
import {
  MessageSquare,
  Mic,
  BookOpen,
  Clock,
  ShieldCheck,
  PhoneCall,
} from 'lucide-react'

export default function Features() {
  const shouldReduceMotion = useReducedMotion()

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
      title: 'Voice Assistance',
      badge: 'Voice Input',
      description:
        'Talk to Dr. Anahitha using your voice for a more natural interaction.',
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.08,
      },
    },
  }

  const cardVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  }

  return (
    <section id="features" className="py-12 sm:py-16 md:py-20 bg-[#FAF8FD] relative scroll-mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Scroll Reveal */}
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2.5"
        >
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blush text-plum border border-rose/30 text-xs font-semibold uppercase tracking-wider">
            <span>Capabilities Overview</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-plum tracking-tight">
            How Dr. Anahitha Can Assist You
          </h2>
          <p className="text-sm sm:text-base text-plum/75 leading-relaxed">
            Explore clear, supportive features designed to help you organize notes, understand everyday health topics, and access safety guidance.
          </p>
        </motion.div>

        {/* Feature Cards Grid: 3 cols (desktop) × 2 cols (tablet) × 1 col (mobile) with Staggered Scroll Reveal */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6"
        >
          {features.map((feature) => {
            const IconComponent = feature.icon

            return (
              <motion.div
                key={feature.title}
                variants={cardVariants}
                whileHover={shouldReduceMotion ? {} : { y: -4, transition: { duration: 0.2 } }}
                className={`group rounded-2xl p-5 sm:p-6 bg-white border ${feature.borderColor} shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl ${feature.color} border ${feature.borderColor} flex items-center justify-center text-plum shadow-inner group-hover:scale-110 group-hover:rotate-1 transition-transform duration-200`}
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
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
