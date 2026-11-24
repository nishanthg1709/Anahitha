import { MessageCircle, ShieldCheck, FileText, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function HowItWorks() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const steps = [
    {
      num: '01',
      title: 'Describe Your Symptoms or Inquiry',
      badge: 'Natural Conversation',
      icon: MessageCircle,
      description:
        'Share health questions, describe wellness concerns, or type lab values using natural language or hands-free Speech-to-Text voice dictation.',
      note: 'No registration required for initial emergency guidance',
    },
    {
      num: '02',
      title: 'Safety Triage & Evidence Retrieval',
      badge: 'Pre-AI Verification',
      icon: ShieldCheck,
      description:
        'Client-side and backend rule systems immediately verify that no urgent red-flag symptoms are present. Verified medical reference literature is retrieved to ground the response.',
      note: 'Automatic diversion to 112 for critical emergency symptoms',
    },
    {
      num: '03',
      title: 'Evidence-Grounded Educational Insights',
      badge: 'Doctor-Ready Guidance',
      icon: FileText,
      description:
        'Receive empathetic explanations, referenced health context, lifestyle considerations, and a prioritized list of clear questions to discuss with your licensed physician.',
      note: 'Educational guidance only • Zero diagnostic claims',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="py-16 sm:py-24 bg-[#FAF8FD] relative scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="reveal-group text-center max-w-3xl mx-auto space-y-4">
          <div className="reveal-item inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-rose animate-pulse" />
            <span className="text-xs font-semibold tracking-wide uppercase text-plum">
              Transparent Workflow
            </span>
          </div>

          <h2 className="reveal-item stagger-1 font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight">
            How ANAHITHA Works
          </h2>

          <p className="reveal-item reveal-fade stagger-2 text-base sm:text-lg text-plum/80 leading-relaxed font-normal">
            A three-step clinical communication pipeline engineered around patient safety, medical evidence retrieval, and non-diagnostic educational clarity.
          </p>
        </div>

        {/* 3 Step Flow */}
        <div className="reveal-group grid grid-cols-1 md:grid-cols-3 gap-8 pt-12 sm:pt-16 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon
            return (
              <div
                key={step.num}
                className={`reveal-item stagger-${idx + 1} relative rounded-3xl bg-white border border-lavender/60 p-6 sm:p-8 shadow-sm flex flex-col justify-between transition-all duration-300 hover:shadow-md hover:border-lavender`}
              >
                {/* Step Header */}
                <div>
                  <div className="flex items-center justify-between pb-6">
                    <span className="font-serif text-2xl font-bold text-plum/30">
                      {step.num}
                    </span>
                    <span className="text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full bg-lavender-light/60 text-plum border border-lavender/40">
                      {step.badge}
                    </span>
                  </div>

                  <div className="w-12 h-12 rounded-2xl bg-lavender-light flex items-center justify-center text-plum shadow-xs mb-5">
                    <Icon className="w-6 h-6 text-plum" />
                  </div>

                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-plum pb-3">
                    {step.title}
                  </h3>

                  <p className="text-sm text-plum/75 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                {/* Step Footer Note */}
                <div className="pt-6 mt-6 border-t border-lavender/40">
                  <div className="text-[11px] font-medium text-plum/60 flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose shrink-0" />
                    <span>{step.note}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Action Prompt */}
        <div className="reveal-group text-center pt-12 sm:pt-16">
          <Link
            to="/chat"
            className="reveal-item inline-flex items-center space-x-2.5 px-8 py-3.5 rounded-full bg-plum text-white font-semibold text-sm shadow-md shadow-plum/20 hover:bg-plum/90 hover:shadow-lg transition-all duration-200 group"
          >
            <span>Experience Dr. Anahitha</span>
            <ArrowRight className="w-4 h-4 text-rose transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  )
}
