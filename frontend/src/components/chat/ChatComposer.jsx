import { useRef, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Send, Mic, MicOff } from 'lucide-react'
import { MODES } from './ChatModes'

export default function ChatComposer({
  inputMessage,
  setInputMessage,
  onSendMessage,
  isThinking,
  activeMode,
  isListening,
  onStartListening,
  onStopListening,
  speechError,
  onDismissSpeechError,
  isSpeechRecognitionSupported,
}) {
  const shouldReduceMotion = useReducedMotion()
  const textareaRef = useRef(null)

  // Auto-resize textarea height smoothly up to a maximum of 140px
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
    }
  }, [inputMessage])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (inputMessage.trim() && !isThinking) {
        onSendMessage()
      }
    }
  }

  const activeModeObj = MODES.find((m) => m.id === activeMode) || MODES[0]

  return (
    <div className="shrink-0 p-2.5 sm:p-3.5 safe-pb-composer bg-white/95 backdrop-blur-md border-t border-lavender/60">
      {/* Listening Indicator with Animated Pulse */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            key="listening-indicator"
            data-testid="listening-indicator"
            aria-live="polite"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
            className="flex items-center space-x-2 px-3.5 py-2.5 bg-lavender/50 rounded-xl mb-2 text-xs font-semibold text-deep-plum border border-lavender animate-pulse shadow-2xs"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emergency-red animate-ping" />
            <Mic className="w-4 h-4 text-emergency-red shrink-0" />
            <span>Listening... speak clearly in English</span>
            <button
              type="button"
              onClick={onStopListening}
              className="ml-auto text-[11px] font-bold underline text-deep-plum hover:text-emergency-red btn-interactive"
            >
              Stop
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Voice Error Banner (e.g. Permission Denied) */}
      <AnimatePresence>
        {speechError && (
          <motion.div
            key="voice-error-banner"
            data-testid="voice-error-banner"
            role="alert"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
            className="flex items-center justify-between px-3.5 py-2 bg-amber-50 rounded-xl mb-2 text-xs text-amber-900 border border-amber-300 shadow-2xs"
          >
            <span>{speechError}</span>
            <button
              type="button"
              onClick={onDismissSpeechError}
              className="text-amber-800 font-bold ml-2 text-sm hover:text-deep-plum btn-interactive"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Composer Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (inputMessage.trim() && !isThinking) {
            onSendMessage()
          }
        }}
        className="rounded-2xl bg-primary-bg border border-lavender shadow-sm p-1.5 sm:p-2 focus-within:border-primary-violet/60 focus-within:ring-2 focus-within:ring-lavender transition-all"
      >
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          <input
            type="text"
            value={inputMessage}
            maxLength={1000}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask Dr. Anahitha in ${activeModeObj.label} mode...`}
            className="flex-grow bg-transparent px-2.5 sm:px-3 py-2 text-sm text-text-main placeholder-text-secondary/70 focus:outline-none min-w-0"
            aria-label="Message Dr. Anahitha"
          />

          {/* Web Speech API Mic Button */}
          {isSpeechRecognitionSupported ? (
            <button
              type="button"
              onClick={isListening ? onStopListening : onStartListening}
              disabled={isThinking}
              data-testid="mic-button"
              className={`btn-interactive p-2.5 sm:p-3 rounded-xl transition-all shrink-0 shadow-xs min-w-[42px] min-h-[42px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-violet ${
                isListening
                  ? 'bg-emergency-red text-white hover:bg-red-700 animate-pulse'
                  : 'bg-white text-primary-violet border border-lavender hover:bg-secondary-bg hover:text-deep-plum'
              }`}
              aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
              title={isListening ? 'Stop microphone' : 'Voice input (English only)'}
            >
              {isListening ? (
                <MicOff className="w-4 h-4 text-white" />
              ) : (
                <Mic className="w-4 h-4 text-primary-violet" />
              )}
            </button>
          ) : null}

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputMessage.trim() || isThinking}
            className="btn-interactive p-2.5 sm:p-3 rounded-xl bg-primary-violet text-white hover:bg-primary-violet/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0 shadow-xs min-w-[42px] min-h-[42px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-violet"
            aria-label="Send message"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Browser Unsupported Note */}
        {!isSpeechRecognitionSupported && (
          <div
            data-testid="voice-unsupported-note"
            className="text-[11px] text-text-secondary italic px-1 pt-1.5"
          >
            Voice input isn&apos;t supported in this browser, but you can always type.
          </div>
        )}

        {/* Status bar: Mode & Character count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-2.5 sm:px-3 pt-1.5 text-[10px] text-text-secondary border-t border-lavender/40 mt-1.5">
          <div className="truncate">
            <span>
              Mode: <strong>{activeModeObj.label}</strong> — {activeModeObj.desc}
            </span>
          </div>
          <div className="shrink-0 self-end sm:self-auto">
            <span
              className={
                inputMessage.length >= 950 ? 'text-emergency-red font-bold' : ''
              }
            >
              {inputMessage.length}/1000
            </span>
          </div>
        </div>
      </form>
    </div>
  )
}
