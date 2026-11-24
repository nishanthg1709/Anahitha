import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0) // Default first FAQ open
  const shouldReduceMotion = useReducedMotion()
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const faqs = [
    {
      question: 'Is Dr. Anahitha a licensed medical doctor?',
      answer:
        'No. Dr. Anahitha is an experimental artificial intelligence healthcare companion developed strictly for educational, learning, and informational conversation. She is not a licensed physician, therapist, or healthcare provider and cannot establish a doctor-patient relationship.',
    },
    {
      question: 'Can ANAHITHA diagnose illnesses or prescribe medications?',
      answer:
        'No. ANAHITHA is intentionally built with strict clinical guardrails that prohibit formulating medical diagnoses, evaluating laboratory blood tests definitively, or recommending pharmaceutical drugs. Always consult a licensed healthcare professional for clinical diagnoses and treatments.',
    },
    {
      question: 'What should I do if I am experiencing a medical emergency?',
      answer:
        'Immediately call 112 (or your country’s local emergency dispatch number). ANAHITHA cannot dispatch emergency personnel, alert paramedics, or handle life-threatening situations. Our browser-side emergency detector screens for critical red-flag terms and immediately redirects to 112 guidance.',
    },
    {
      question: 'How is my personal health information protected?',
      answer:
        'Your conversations are transmitted securely via TLS 1.3 encryption and stored with strict database isolation. We never sell, share, or monetize health data to advertising brokers or insurers. You retain full data sovereignty with one-click conversation and account deletion in Settings.',
    },
    {
      question: 'Can I use voice dictation to converse with ANAHITHA?',
      answer:
        'Yes. ANAHITHA supports accessible hands-free Speech-to-Text voice dictation powered by browser-native Web Speech recognition. In the chat interface, tap the microphone button to convert your spoken words directly into text.',
    },
    {
      question: 'How does the 3D Sanctuary Solarium work on desktop and mobile?',
      answer:
        'The Sanctuary Solarium is a procedural Three.js WebGL clinical environment with PBR materials and circadian dawn illumination. On mobile devices with a gyroscope, you can opt into motion tilt parallax. If your operating system has prefers-reduced-motion enabled, animations gracefully freeze into a static, calm presentation.',
    },
  ]

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

  return (
    <section
      ref={sectionRef}
      id="faq"
      className="py-16 sm:py-24 bg-gradient-to-b from-[#FAF8FD] via-lavender-light/15 to-[#FAF8FD] relative scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="reveal-group text-center space-y-4">
          <div className="reveal-item inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
            <HelpCircle className="w-3.5 h-3.5 text-plum" />
            <span className="text-xs font-semibold tracking-wide uppercase text-plum">
              Frequently Asked Questions
            </span>
          </div>

          <h2 className="reveal-item stagger-1 font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight">
            Clear Answers on Care &amp; Capabilities
          </h2>

          <p className="reveal-item reveal-fade stagger-2 text-base sm:text-lg text-plum/80 leading-relaxed font-normal">
            Understand the boundaries, privacy protocols, and technical architecture behind Dr. Anahitha.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="reveal-group pt-12 space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={faq.question}
                className={`reveal-item stagger-${Math.min(idx + 1, 4)} rounded-2xl border transition-all duration-200 ${
                  isOpen
                    ? 'bg-white border-lavender shadow-sm ring-1 ring-lavender/30'
                    : 'bg-white/70 border-lavender/50 hover:bg-white hover:border-lavender'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                  id={`faq-question-${idx}`}
                  className="btn-interactive w-full py-4.5 px-6 text-left flex items-center justify-between space-x-4 focus-visible:outline-2 focus-visible:outline-plum focus-visible:outline-offset-2 rounded-2xl"
                >
                  <span className="font-serif text-base sm:text-lg font-bold text-plum">
                    {faq.question}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen
                        ? 'bg-plum text-white rotate-180'
                        : 'bg-lavender-light text-plum'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-answer-${idx}`}
                      role="region"
                      aria-labelledby={`faq-question-${idx}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.22,
                        ease: 'easeInOut',
                      }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-sm sm:text-base text-plum/75 leading-relaxed border-t border-lavender/30 mt-1">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
