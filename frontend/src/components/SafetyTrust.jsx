import { motion, useReducedMotion } from 'framer-motion'
import { ShieldAlert, Stethoscope, FileX } from 'lucide-react'

export default function SafetyTrust() {
  const shouldReduceMotion = useReducedMotion()

  const safetyPoints = [
    {
      title: 'Not a Licensed Doctor',
      desc: 'Dr. Anahitha is an experimental AI web assistant built for learning and informational conversation. She is not a physician, therapist, or healthcare provider.',
      icon: Stethoscope,
      status: 'Current Boundary',
    },
    {
      title: 'Never Diagnoses or Prescribes',
      desc: 'This application cannot evaluate lab tests, identify illnesses, suggest medications, or alter medical treatment plans in any way.',
      icon: FileX,
      status: 'Current Boundary',
    },
    {
      title: 'Not for Medical Emergencies',
      desc: 'This tool cannot handle urgent health crises, cannot send help, and must never be used when immediate medical attention is required.',
      icon: ShieldAlert,
      status: 'Current Boundary',
    },
    {
      title: 'Real-time Emergency Screening',
      desc: 'Rule-based emergency detection runs in your browser and on the backend before any AI call, immediately intercepting critical symptoms with 112 guidance.',
      icon: ShieldAlert,
      status: 'Active Safeguard',
    },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.1,
      },
    },
  }

  const cardVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: 'easeOut' },
    },
  }

  return (
    <section id="safety" className="py-12 sm:py-16 md:py-20 bg-[#FAF8FD] relative scroll-mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="rounded-3xl bg-gradient-to-br from-white via-blush/30 to-lavender-light/50 border border-lavender p-6 sm:p-10 lg:p-12 shadow-lg relative overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Clear Honest Boundaries */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-blush text-plum border border-rose/30 text-xs font-semibold uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4 text-plum" />
                <span>Safety &amp; Clinical Boundaries</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-plum tracking-tight leading-snug">
                Clear Boundaries. Honest Capabilities.
              </h2>

              <p className="text-base text-plum/80 leading-relaxed font-normal">
                Dr. Anahitha is designed with strict safety boundaries and healthcare guardrails. We believe healthcare-adjacent
                technology must be completely transparent about what it can and cannot do.
              </p>

              <div className="p-4 rounded-2xl bg-white/95 border border-lavender shadow-sm text-xs text-plum space-y-1">
                <strong className="block font-bold text-plum">Essential Notice:</strong>
                <p className="text-plum/80 leading-relaxed">
                  Always consult a qualified medical professional for health questions, diagnoses,
                  or treatment decisions. Never delay seeking professional care because of something
                  you read in an AI application.
                </p>
              </div>
            </div>

            {/* Right Column: 4 Grounded Cards with Staggered Entrance & Hover Lift */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {safetyPoints.map((item) => {
                const IconComponent = item.icon
                const isPlanned = item.status === 'Planned Feature'

                return (
                  <motion.div
                    key={item.title}
                    variants={cardVariants}
                    whileHover={shouldReduceMotion ? {} : { y: -3, transition: { duration: 0.2 } }}
                    className="group p-6 rounded-3xl bg-white/95 border border-lavender/70 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-lavender-light border border-lavender flex items-center justify-center text-plum group-hover:scale-105 transition-transform duration-200">
                          <IconComponent className="w-6 h-6 text-plum" />
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                            isPlanned
                              ? 'bg-lavender-light text-plum border-lavender'
                              : 'bg-blush text-plum border-rose/30'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-plum mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-plum/75 leading-relaxed font-normal">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
