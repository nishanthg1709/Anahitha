import {
  MessageSquare,
  Mic,
  BookOpen,
  Clock,
  ShieldCheck,
  ClipboardList,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'
import InteractiveCard from './InteractiveCard'
import {
  MaskedHeading,
  MaskedReveal,
  FadeUp,
  StaggerGroup,
  StaggerItem,
} from './reveal/EditorialReveal'

export default function Features() {
  const sectionRef = useScrollReveal({ threshold: 0.08 })

  const capabilities = [
    {
      title: 'AI Health Conversations',
      badge: 'Multi-Turn Dialogue',
      description:
        'Engage in continuous, empathetic dialogue with Dr. Anahitha to explore everyday health topics, ask symptom questions, and understand general wellness principles.',
      detailText:
        'Context-aware conversational flows maintain memory across dialogue turns. Built to translate complex physiological processes into accessible analogies without ever generating clinical diagnoses or prescribing treatments.',
      keyPoints: ['Multi-turn context', 'Accessible analogies', 'Strict safe boundaries'],
      icon: MessageSquare,
      color: 'bg-lavender-light text-plum',
      borderColor: 'border-lavender',
    },
    {
      title: 'Speech-to-Text Voice Input',
      badge: 'Browser Microphone',
      description:
        'Speak your concerns naturally with hands-free browser voice recognition, automatically converting your spoken thoughts into clear conversational messages.',
      detailText:
        'Powered by the browser Web Speech API (supported in browsers like Chrome, Edge, and Safari). Transcribes speech directly into the message input for review before sending.',
      keyPoints: ['Hands-free dictation', 'Browser native', 'Client-side processing'],
      icon: Mic,
      color: 'bg-blush/60 text-plum',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Verified Medical Knowledge',
      badge: 'Evidence Synthesis',
      description:
        'Access clear, educational health summaries informed by authoritative clinical guidelines and peer-reviewed health references rather than unvetted web sources.',
      detailText:
        'Knowledge retrieval synthesizes evidence from curated MedlinePlus (U.S. National Library of Medicine / NIH) health references. Displays clickable source domain links in chat responses.',
      keyPoints: ['Literature grounded', 'Authoritative sources', 'Consensus-aligned'],
      icon: BookOpen,
      color: 'bg-lavender-light text-plum',
      borderColor: 'border-lavender',
    },
    {
      title: 'Pre-AI Emergency Screening',
      badge: 'Active Guardrails',
      description:
        'Client-side and backend rule algorithms continuously inspect incoming messages for critical red-flag terms, immediately prioritizing 112 emergency routing.',
      detailText:
        'Deterministic regex and keyword heuristics run before any LLM inference. Detects acute red flags like chest pain, stroke symptoms, and severe trauma, triggering immediate diversion to emergency dispatch.',
      keyPoints: ['Zero-latency triage', '112 emergency diversion', 'Hard guardrails'],
      icon: ShieldCheck,
      color: 'bg-blush/60 text-plum',
      borderColor: 'border-rose/30',
    },
    {
      title: 'Private Session History',
      badge: 'Data Sovereignty',
      description:
        'Securely revisit your past health discussions whenever you need them. Review previous notes or permanently delete individual chats or your saved data at any time.',
      detailText:
        'We never sell data to commercial advertisers. Operational data flows strictly to essential providers: Google AI Studio processes prompts for replies, Firebase handles login, and Supabase stores authenticated chats with one-click data wiping in Settings. Guest sessions are never stored in any database.',
      keyPoints: ['No ad selling', 'Full data control', 'One-click wipe'],
      icon: Clock,
      color: 'bg-lavender-light text-plum',
      borderColor: 'border-lavender',
    },
    {
      title: 'Doctor Visit Preparation',
      badge: 'Patient Empowerment',
      description:
        'Organize your personal health questions, timelines, and symptom notes into structured, prioritized points to make your licensed doctor appointments more productive.',
      detailText:
        'Organizes symptom observations into a concise, chronological briefing format within the chat to help you communicate clearly during your doctor appointments.',
      keyPoints: ['Symptom timeline', 'Prioritized questions', 'Visit optimization'],
      icon: ClipboardList,
      color: 'bg-blush/60 text-plum',
      borderColor: 'border-rose/30',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="capabilities"
      className="py-16 sm:py-24 bg-[#FAF8FD] relative scroll-mt-20 lg:scroll-mt-24 overflow-hidden"
    >
      {/* Anchor alias for backwards compatibility */}
      <span id="features" className="sr-only" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Masked Reveal & Visual Hierarchy */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <MaskedReveal delay={0.02}>
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white border border-lavender/60 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-plum" />
              <span className="typo-eyebrow text-xs font-semibold tracking-wider uppercase text-plum">
                Healthcare Capabilities
              </span>
            </div>
          </MaskedReveal>

          <MaskedHeading
            as="h2"
            delay={0.06}
            stagger={0.1}
            className="typo-section-heading font-sans text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight leading-[1.15]"
            lines={['How Dr. Anahitha Can Assist You']}
          />

          <FadeUp delay={0.16} as="p" className="typo-subheading text-base sm:text-lg text-plum/85 leading-relaxed font-normal">
            Explore carefully engineered, supportive capabilities designed to assist health discovery, clarify medical concepts, and prepare you for clinical consultations.
          </FadeUp>
        </div>

        {/* 6 Capabilities Cards Grid: Staggered Progressive Entrance */}
        <StaggerGroup
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch"
          staggerDelay={0.08}
        >
          {capabilities.map((feature, idx) => (
            <StaggerItem key={feature.title} className="h-full">
              <InteractiveCard
                title={feature.title}
                badge={feature.badge}
                description={feature.description}
                detailText={feature.detailText}
                keyPoints={feature.keyPoints}
                icon={feature.icon}
                iconBg={feature.color}
                borderColor={feature.borderColor}
                staggerClass={`stagger-${idx + 1}`}
                footerNote="Educational & Supportive"
              />
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* Dedicated Route Preview Link */}
        <FadeUp delay={0.2} className="text-center pt-10 sm:pt-14">
          <Link
            to="/features"
            className="btn-interactive typo-button inline-flex items-center space-x-2 px-6 py-3 rounded-full bg-white border border-lavender text-plum font-semibold text-sm hover:bg-lavender-light/40 transition-all shadow-xs"
          >
            <span>Explore All Features &amp; Consultation Modes</span>
            <ArrowRight className="w-4 h-4 text-plum" />
          </Link>
        </FadeUp>
      </div>
    </section>
  )
}
