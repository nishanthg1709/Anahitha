import { Link } from 'react-router-dom'
import { Volume2, Sparkles, Bot, User, Mic, ArrowRight } from 'lucide-react'

export default function TextVoicePreview() {
  return (
    <section id="preview" className="py-24 bg-gradient-to-b from-[#FAF8FD] via-lavender-light/30 to-[#FAF8FD] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-lavender-light text-plum border border-lavender text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-plum" />
            <span>Interactive Experience</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-plum tracking-tight">
            Thoughtful, Plain-English Dialogue
          </h2>
          <p className="text-base sm:text-lg text-plum/75 leading-relaxed">
            See how Dr. Anahitha helps organize everyday wellness thoughts, clarifies definitions,
            and suggests practical habits in simple English.
          </p>
        </div>

        {/* Interface Demonstration Card */}
        <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-lavender/60 overflow-hidden">
          {/* Top Device Bar */}
          <div className="bg-lavender-light/60 px-6 py-4 border-b border-lavender flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-plum flex items-center justify-center text-rose">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-plum flex items-center space-x-2">
                  <span>Dr. Anahitha AI Companion</span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Live Demo
                  </span>
                </div>
                <div className="text-[11px] text-plum/70 font-medium">Educational health &amp; wellness consultation</div>
              </div>
            </div>

            <Link
              to="/chat"
              className="text-xs font-semibold text-plum bg-white px-3 py-1.5 rounded-lg border border-lavender hover:bg-lavender-light/60 transition-colors inline-flex items-center space-x-1"
            >
              <span>Try Live Chat</span>
              <ArrowRight className="w-3 h-3 text-plum" />
            </Link>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Conversation Flow */}
            <div className="space-y-4">
              {/* User Message */}
              <div className="flex items-start space-x-3 max-w-xl">
                <div className="w-8 h-8 rounded-full bg-lavender-light flex items-center justify-center shrink-0 text-plum mt-1">
                  <User className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-2xl rounded-tl-sm bg-blush/60 border border-rose/30 text-plum text-sm leading-relaxed shadow-sm">
                  <p className="font-semibold text-xs text-plum/60 mb-1">User</p>
                  I have had a mild, dull headache for the past two mornings after long hours at my laptop. How can I think about this?
                </div>
              </div>

              {/* Dr. Anahitha Response */}
              <div className="flex items-start justify-end space-x-3">
                <div className="max-w-2xl p-5 rounded-2xl rounded-tr-sm bg-lavender-light/40 border border-lavender text-plum text-sm leading-relaxed shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-lavender/50 pb-2">
                    <span className="font-semibold text-xs text-plum flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-plum" />
                      <span>Dr. Anahitha</span>
                    </span>
                    <span className="text-[10px] font-bold uppercase bg-white text-plum px-2.5 py-0.5 rounded-full border border-lavender">
                      Lifestyle &amp; Wellness Mode
                    </span>
                  </div>

                  <p>
                    Waking up with dull head tension after long computer work is common, often related to screen glare, posture, or hydration.
                  </p>

                  <div className="p-3.5 rounded-xl bg-white/80 border border-lavender/60 text-xs text-plum space-y-1.5">
                    <div className="font-bold text-plum">Points to Consider:</div>
                    <ul className="list-disc list-inside space-y-1 text-plum/80">
                      <li>Check your screen distance and desk ergonomics.</li>
                      <li>Keep water nearby to maintain consistent hydration through the day.</li>
                      <li>Note when the discomfort starts so you have clear details for your physician.</li>
                    </ul>
                  </div>

                  <p className="text-xs text-plum/70 italic border-t border-lavender/50 pt-2">
                    Educational notice: If symptoms persist or worsen, please consult your healthcare provider.
                  </p>
                </div>
                <div className="w-8 h-8 rounded-full bg-plum flex items-center justify-center shrink-0 text-white mt-1 shadow-sm">
                  <Bot className="w-4 h-4 text-rose" />
                </div>
              </div>
            </div>

            {/* Voice Capabilities Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-lavender-light/30 border border-lavender space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-plum/10 flex items-center justify-center text-plum shrink-0">
                    <Volume2 className="w-5 h-5 text-plum" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-plum flex items-center space-x-2">
                      <span>Voice Input &amp; Audio Guidance</span>
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <span>Web Speech Active</span>
                      </span>
                    </div>
                    <div className="text-xs text-plum/75">
                      Talk hands-free using browser speech-to-text in English, or listen to Dr. Anahitha's answers read aloud.
                    </div>
                  </div>
                </div>

                <Link
                  to="/chat"
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-lavender text-xs font-semibold text-plum hover:bg-lavender-light transition-colors shrink-0 shadow-xs"
                >
                  <Mic className="w-3.5 h-3.5 text-plum" />
                  <span>Start Voice Chat</span>
                </Link>
              </div>

              <p className="text-[11px] text-plum/70 italic pt-1">
                * Voice features use your browser's native Web Speech API. All emergency detection runs before any voice processing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
