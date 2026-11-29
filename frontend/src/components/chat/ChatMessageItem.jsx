import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import {
  Bot,
  User,
  Sparkles,
  AlertTriangle,
  ShieldAlert,
  PhoneCall,
  RefreshCw,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react'
import { MODES } from './ChatModes'

export default function ChatMessageItem({ msg, onRetry }) {
  const shouldReduceMotion = useReducedMotion()
  const isUser = msg.sender === 'user'
  const isError = Boolean(msg.isError)
  const isEmergency = Boolean(msg.isEmergency)

  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!msg.text) return
    try {
      await navigator.clipboard.writeText(msg.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore copy error
    }
  }

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-start space-x-2.5 sm:space-x-3 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {/* Assistant AI Avatar / Brand Icon */}
      {!isUser && (
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white shrink-0 shadow-2xs mt-1 ${
            isEmergency ? 'bg-emergency-red' : isError ? 'bg-amber-600' : 'bg-primary-violet'
          }`}
        >
          {isEmergency ? (
            <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : isError ? (
            <ShieldAlert className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          )}
        </div>
      )}

      <div className={`max-w-xl space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
        {/* 1) Emergency Interception Card */}
        {isEmergency ? (
          <div
            data-testid="emergency-card"
            className="p-4 sm:p-5 rounded-2xl bg-red-50 border-2 border-emergency-red text-deep-plum shadow-sm space-y-3"
          >
            <div className="flex items-center space-x-2 text-emergency-red font-bold text-xs uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4 fill-current shrink-0" />
              <span>Emergency Assistance Recommended</span>
            </div>

            <p className="text-sm font-semibold leading-relaxed text-deep-plum">
              {msg.text}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <a
                href="tel:112"
                className="btn-interactive inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emergency-red text-white text-xs font-bold shadow hover:bg-red-700 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 fill-current" />
                <span>Call 112</span>
              </a>

              <Link
                to="/emergency"
                className="btn-interactive px-4 py-2.5 rounded-xl bg-white border border-emergency-red/40 text-emergency-red text-xs font-bold hover:bg-red-50 transition-colors"
              >
                Emergency First-Aid Guides
              </Link>
            </div>

            <p className="text-[11px] text-text-secondary italic pt-1">
              Outside India? Dial your local emergency number. ANAHITHA cannot contact emergency services or dispatch help for you.
            </p>
          </div>
        ) : isError ? (
          /* 2) Error & Retry Card */
          <div
            data-testid="error-card"
            className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-deep-plum shadow-2xs space-y-3"
          >
            <div className="flex items-center space-x-2 text-amber-900 font-semibold text-xs">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Connection Notice</span>
            </div>

            <p className="text-xs text-text-main leading-relaxed">
              {msg.text}
            </p>

            <div className="p-2.5 rounded-xl bg-white/80 border border-amber-200 text-[11px] text-text-secondary flex items-center justify-between gap-2">
              <span>For urgent health issues, please dial <strong>112</strong> immediately.</span>
              <a href="tel:112" className="text-emergency-red font-bold underline shrink-0">
                Call 112
              </a>
            </div>

            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(msg.failedMessage, msg.failedMode)}
                className="btn-interactive inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-deep-plum text-white text-xs font-semibold shadow hover:bg-deep-plum/90 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 text-lavender" />
                <span>Retry</span>
              </button>
            )}
          </div>
        ) : (
          /* 3) Standard Message Bubble */
          <div
            className={`p-3.5 sm:p-4 rounded-2xl text-sm leading-relaxed shadow-xs relative group ${
              isUser
                ? 'bg-lavender/60 border border-lavender text-deep-plum rounded-tr-sm ml-6 sm:ml-8'
                : 'bg-white border border-lavender/80 text-text-main rounded-tl-sm mr-6 sm:mr-8'
            }`}
          >
            {isUser ? (
              <p className="whitespace-pre-wrap">{msg.text}</p>
            ) : (
              <div className="markdown-content text-text-main leading-relaxed space-y-2">
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1 last:mb-0">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1 last:mb-0">{children}</ol>,
                    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                    strong: ({ children }) => <strong className="font-semibold text-deep-plum">{children}</strong>,
                    h3: ({ children }) => <h3 className="font-bold text-base text-deep-plum mt-3 mb-1.5">{children}</h3>,
                    h4: ({ children }) => <h4 className="font-bold text-sm text-deep-plum mt-2 mb-1">{children}</h4>,
                  }}
                >
                  {msg.text}
                </ReactMarkdown>

                {/* Retrieved Trusted Sources Citation Pills */}
                {msg.sources && msg.sources.length > 0 && (
                  <div
                    data-testid="trusted-sources-container"
                    className="pt-2 mt-2 border-t border-lavender/50 space-y-1.5"
                  >
                    <p className="text-[11px] font-semibold text-text-secondary flex items-center space-x-1">
                      <BookOpen className="w-3 h-3 text-primary-violet" />
                      <span>Trusted Health Sources:</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1 text-[11px] font-medium text-deep-plum bg-secondary-bg hover:bg-lavender px-2.5 py-1 rounded-full border border-lavender transition-colors shadow-2xs"
                          title={`${src.title} (${src.publisher})`}
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-text-secondary/70" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Copy Button for Assistant Messages */}
            {!isUser && (
              <div className="pt-2 mt-2 border-t border-lavender/30 flex items-center justify-between text-[11px] text-text-secondary">
                <span className="text-[10px] text-text-secondary/70">Educational assistance</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-interactive inline-flex items-center space-x-1 px-2 py-0.5 rounded-md hover:bg-secondary-bg text-text-secondary hover:text-text-main transition-colors"
                  title="Copy response to clipboard"
                  aria-label="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700 font-medium">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Message Timestamp & Mode tag */}
        <div
          className={`flex items-center space-x-2 text-[10px] text-text-secondary/70 px-1 ${
            isUser ? 'justify-end' : 'justify-start'
          }`}
        >
          {msg.timestamp && <span>{msg.timestamp}</span>}
          {msg.mode && (
            <span className="capitalize bg-secondary-bg px-1.5 py-0.5 rounded text-text-secondary font-medium border border-lavender/50">
              {MODES.find((m) => m.id === msg.mode)?.label || msg.mode}
            </span>
          )}
        </div>
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-secondary-bg border border-lavender flex items-center justify-center text-deep-plum shrink-0 shadow-2xs mt-1">
          <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </div>
      )}
    </motion.div>
  )
}
