import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { MaskedHeading, MaskedReveal, FadeUp } from './reveal/EditorialReveal'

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
        'We never sell, rent, or share personal health inquiries with commercial advertisers or data brokers. To operate the service, in-flight prompts are processed by Google AI Studio (Gemini API) to generate responses, and Firebase handles authentication. For signed-in users, conversation history is stored in Supabase PostgreSQL (isolated by user ID), where you can delete individual chats or wipe all application data in Settings. Guest sessions are never stored on any database. Because prompts are processed by cloud AI endpoints, please never enter real names, government IDs, or sensitive medical records.',
    },
    {
      question: 'Can I use voice dictation to converse with ANAHITHA?',
      answer:
        'Yes. In supported browsers (such as Chrome, Edge, and Safari), ANAHITHA provides hands-free Speech-to-Text voice dictation powered by the browser Web Speech API. Tap the microphone button in chat to transcribe your voice directly into the input box before sending.',
    },
    {
      question: 'How does ANAHITHA work on desktop and mobile?',
      answer:
        'ANAHITHA is a modern, responsive web application designed for fast, seamless performance across all modern browsers, laptops, tablets, and smartphones. It features accessible voice dictation, intuitive clinical mode switching, and respects your device accessibility and motion preferences automatically.',
    },
  ]

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

  return (
    <section
      ref={sectionRef}
      id="faq"
      className="py-16 sm:py-24 bg-gradient-to-b from-[#FAF8FD] via-lavender-light/15 to-[#FAF8FD] relative scroll-mt-20 lg:scroll-mt-24 overflow-hidden"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Masked Reveal */}
        <div className="text-center space-y-4">
          <MaskedReveal delay={0.02}>
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
              <HelpCircle className="w-3.5 h-3.5 text-plum" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider uppercase text-plum">
                Frequently Asked Questions
              </span>
            </div>
          </MaskedReveal>

          <MaskedHeading
            as="h2"
            delay={0.06}
            stagger={0.1}
            className="typo-section-heading font-sans text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight leading-[1.15]"
            lines={['Clear Answers on Care & Capabilities']}
          />

          <FadeUp delay={0.16} as="p" className="typo-subheading text-base sm:text-lg text-plum/85 leading-relaxed font-normal">
            Understand the boundaries, privacy protocols, and technical architecture behind Dr. Anahitha.
          </FadeUp>
        </div>

        {/* FAQ Accordion List - Immediate interactive responsiveness */}
        <div className="pt-12 space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={faq.question}
                className={`rounded-2xl border transition-all duration-200 ${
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
                  <span className="font-sans text-base sm:text-lg font-semibold text-plum">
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
                        duration: shouldReduceMotion ? 0 : 0.25,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 typo-body-secondary text-sm sm:text-base text-plum/85 leading-relaxed font-normal border-t border-lavender/30">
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
