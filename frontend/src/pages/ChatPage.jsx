import { useState, useRef, useEffect, lazy, Suspense } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import {
  Send,
  ArrowLeft,
  PhoneCall,
  AlertTriangle,
  RotateCcw,
  Activity,
  BookOpen,
  CalendarCheck,
  Smile,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Bot,
  User,
  ShieldAlert,
  Mic,
  MicOff,
  ExternalLink,
} from 'lucide-react'
import {
  detectEmergency,
  CRISIS_CARING_MESSAGE,
  EMERGENCY_SERIOUS_GUIDANCE,
} from '../utils/emergencyDetector'
import { useAuth } from '../hooks/useAuth'
import { getApiUrl } from '../lib/api'

// Lazy-load Three.js 3D environment canvas chunk to guarantee zero layout shift
const EnvironmentCanvas = lazy(() => import('../components/environment/EnvironmentCanvas'))

const MODES = [
  { id: 'chat', label: '24/7 Chat', icon: MessageSquare, desc: 'Empathetic listening and health dialogue' },
  { id: 'symptoms', label: 'Understand Symptoms', icon: Activity, desc: 'Organize symptom notes for your doctor' },
  { id: 'info', label: 'Health Information', icon: BookOpen, desc: 'Plain English medical definitions' },
  { id: 'guidance', label: 'Personalized Guidance', icon: CalendarCheck, desc: 'Daily habits and non-clinical guidance' },
  { id: 'wellness', label: 'Lifestyle & Wellness', icon: Smile, desc: 'Sleep, gentle movement, and stress support' },
]

const STARTER_PROMPTS = [
  { text: 'Help me organize my symptom timeline for my doctor appointment', mode: 'symptoms' },
  { text: 'Tips for improving my sleep posture to reduce morning neck stiffness', mode: 'wellness' },
  { text: 'Can you explain what systolic and diastolic blood pressure mean?', mode: 'info' },
  { text: 'Simple daily reminders to build a steady water drinking habit', mode: 'guidance' },
]

function generateMessageId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random()}`
}

export default function ChatPage({ initialEmergencyMode = false }) {
  const shouldReduceMotion = useReducedMotion()
  const { session, user } = useAuth()
  const location = useLocation()
  const isEmergencyMode =
    initialEmergencyMode ||
    location.pathname === '/emergency-chat' ||
    new URLSearchParams(location.search).get('emergency') === 'true'

  const [activeMode, setActiveMode] = useState('chat')
  const [inputMessage, setInputMessage] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [waitDuration, setWaitDuration] = useState(0)
  const [conversationId, setConversationId] = useState(null)
  const [pedestalFeedback, setPedestalFeedback] = useState(false)

  // Voice state (Speech-to-Text via Web Speech API)
  const [isListening, setIsListening] = useState(false)
  const [speechError, setSpeechError] = useState(null)
  const isSpeechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  const recognitionRef = useRef(null)

  const [messages, setMessages] = useState(() => {
    if (isEmergencyMode) {
      return [
        {
          id: 'welcome-emergency',
          sender: 'anahitha',
          mode: 'chat',
          text: "Hello, I am Dr. Anahitha. You are in 24/7 Emergency Guidance Mode. This is a private, unrecorded guest session — no login or signup is required. If you or someone nearby is experiencing a life-threatening crisis (such as sudden chest pressure, stroke symptoms, difficulty breathing, poisoning, or thoughts of self-harm), please dial 112 immediately. What symptoms or emergency questions can I help you understand right now?",
          isEmergency: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]
    }
    return [
      {
        id: 'welcome',
        sender: 'anahitha',
        mode: 'chat',
        text: "Hello, I am Dr. Anahitha. I am an educational AI companion designed to help you organize notes about symptoms, understand everyday health topics in simple English, and build mindful wellness routines. How can I support you today?",
        isEmergency: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]
  })

  const chatEndRef = useRef(null)

  // Scroll to bottom whenever messages or thinking state changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [messages, isThinking, waitDuration])

  // Track thinking wait duration for 5s warning notice
  useEffect(() => {
    if (!isThinking) return
    const timer = setInterval(() => {
      setWaitDuration((prev) => prev + 1)
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [isThinking])

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // Ignore speech recognition cleanup errors
        }
      }
    }
  }, [])

  const startListening = () => {
    setSpeechError(null)
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)

    if (!SpeechRecognition) {
      setSpeechError("Voice input isn't supported in this browser, but you can always type.")
      return
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }

      const recognition = new SpeechRecognition()
      recognition.lang = 'en-US'
      recognition.interimResults = false
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setIsListening(true)
        setSpeechError(null)
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          setSpeechError('Microphone access was blocked. You can still type your message.')
        } else if (event.error !== 'aborted') {
          setSpeechError('Voice input was interrupted. You can still type your message.')
        }
      }

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || ''
        const trimmed = transcript.trim()
        if (!trimmed) return

        // Speech-to-text transcription: converts speech into text and places it in the chat input
        setInputMessage((prev) => {
          const combined = prev ? `${prev} ${trimmed}` : trimmed
          return combined.slice(0, 1000)
        })
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setIsListening(false)
      setSpeechError('Microphone access was blocked. You can still type your message.')
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore stop error
      }
    }
    setIsListening(false)
  }

  const handleSendMessage = async (customText, customMode) => {
    const rawText = customText !== undefined ? customText : inputMessage
    const modeToUse = customMode !== undefined ? customMode : activeMode
    const trimmed = (rawText || '').trim()
    if (!trimmed || isThinking) return

    const nowTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    // 1. Append User Message
    const userMsg = {
      id: generateMessageId('user'),
      sender: 'user',
      mode: modeToUse,
      text: trimmed,
      timestamp: nowTimestamp,
    }

    setMessages((prev) => [...prev, userMsg])
    if (customText === undefined) {
      setInputMessage('')
    }

    // 2. Client-Side Safety Screener: MUST run BEFORE any network or AI call
    const safetyCheck = detectEmergency(trimmed)
    if (safetyCheck.isEmergency) {
      const emergencyReplyText =
        safetyCheck.category === 'CRISIS_SELF_HARM'
          ? CRISIS_CARING_MESSAGE
          : (safetyCheck.guidanceMessage || EMERGENCY_SERIOUS_GUIDANCE)

      const emergencyReply = {
        id: generateMessageId('emergency'),
        sender: 'anahitha',
        mode: modeToUse,
        text: emergencyReplyText,
        isEmergency: true,
        category: safetyCheck.category,
        timestamp: nowTimestamp,
      }
      setMessages((prev) => [...prev, emergencyReply])

      // For authenticated sessions, communicate emergency turn to backend for persistence
      // without delaying immediate guidance or showing duplicate messages
      if (!isEmergencyMode && session?.access_token) {
        const reqHeaders = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        }
        const recentHistory = messages
          .filter((m) => !m.isEmergency && !m.isError && m.id !== 'welcome' && !String(m.id).startsWith('welcome-'))
          .slice(-6)
          .map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          }))

        const payload = {
          message: trimmed,
          mode: modeToUse,
          history: recentHistory,
          conversation_id: conversationId || null,
        }

        fetch(getApiUrl('/api/chat'), {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify(payload),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.conversation_id) {
              setConversationId(data.conversation_id)
            }
          })
          .catch(() => {
            // Network or persistence failure must never delay or degrade emergency guidance
          })
      }

      return
    }

    // 3. Normal Flow: Call backend POST /api/chat
    setIsThinking(true)
    setWaitDuration(0)
    try {
      const reqHeaders = { 'Content-Type': 'application/json' }
      if (!isEmergencyMode && session?.access_token) {
        reqHeaders['Authorization'] = `Bearer ${session.access_token}`
      }

      // Prepare recent conversation history (excluding system welcome, emergency alerts, and errors)
      const recentHistory = messages
        .filter((m) => !m.isEmergency && !m.isError && m.id !== 'welcome' && !String(m.id).startsWith('welcome-'))
        .slice(-6)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text,
        }))

      const payload = {
        message: trimmed,
        mode: modeToUse,
        history: recentHistory,
        conversation_id: isEmergencyMode ? null : (conversationId || null),
      }

      const response = await fetch(getApiUrl('/api/chat'), {
        method: 'POST',
        headers: reqHeaders,
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`)
      }

      const data = await response.json()

      if (!isEmergencyMode && data.conversation_id) {
        setConversationId(data.conversation_id)
      }

      // If backend flagged emergency, show the exact same emergency card
      if (data.emergency) {
        const backendEmergencyReply = {
          id: generateMessageId('emergency-backend'),
          sender: 'anahitha',
          mode: modeToUse,
          text: data.reply || EMERGENCY_SERIOUS_GUIDANCE,
          isEmergency: true,
          category: data.category,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, backendEmergencyReply])
      } else {
        const botReply = {
          id: generateMessageId('bot'),
          sender: 'anahitha',
          mode: modeToUse,
          text: data.reply || "Dr. Anahitha is here to help with your health questions.",
          sources: data.sources || [],
          isEmergency: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, botReply])
      }
    } catch {
      const errorReply = {
        id: generateMessageId('err'),
        sender: 'system-error',
        mode: modeToUse,
        text: "Dr. Anahitha is temporarily unable to connect to the knowledge engine. Please try again in a few moments, or if this is an urgent health concern, please consult a healthcare provider or call 112.",
        failedMessage: trimmed,
        failedMode: modeToUse,
        isError: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages((prev) => [...prev, errorReply])
    } finally {
      setIsThinking(false)
      setWaitDuration(0)
    }
  }

  const handleRetry = (failedText, failedMode) => {
    handleSendMessage(failedText, failedMode)
  }

  const handleResetChat = () => {
    setConversationId(null)
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'anahitha',
        mode: activeMode,
        text: isEmergencyMode
          ? "You are in 24/7 Emergency Guidance Mode (Private Guest Session). If facing a medical emergency, call 112 immediately. What symptoms or emergency questions can I help you understand right now?"
          : "Welcome back. I am Dr. Anahitha. Feel free to choose a focus mode below or ask an everyday wellness question.",
        isEmergency: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ])
  }

  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-[#FAF8FD] text-plum font-sans flex flex-col relative overflow-hidden selection:bg-lavender selection:text-plum">
      {/* 0) 3D Sanctuary Solarium Spatial Stage Background */}
      <div
        className="absolute inset-0 z-0 pointer-events-auto"
        data-testid="solarium-stage-container"
      >
        <Suspense
          fallback={
            <div className="environment-canvas-fallback absolute inset-0 w-full h-full">
              <div className="environment-fallback-glow" />
            </div>
          }
        >
          <EnvironmentCanvas
            className="w-full h-full"
            framing="chat"
            onPedestalActivate={() => {
              setPedestalFeedback(true)
              setTimeout(() => setPedestalFeedback(false), 3000)
            }}
          />
        </Suspense>
        {/* Subtle atmospheric vignette to preserve Solarium clarity while maintaining readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#FAF8FD]/20 via-transparent to-[#FAF8FD]/30 pointer-events-none" />
      </div>

      {/* 1) Top Header */}
      <header className="relative z-30 sticky top-0 bg-white/92 backdrop-blur-xl border-b border-lavender/60 px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between shadow-xs shrink-0 pointer-events-auto gap-2">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <Link
            to="/"
            className="btn-interactive p-1.5 sm:p-2 rounded-xl text-plum/70 hover:text-plum hover:bg-lavender-light/60 transition-colors shrink-0 min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center"
            title="Back to Landing Page"
            aria-label="Back to Landing Page"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </Link>

          {/* Dr. Anahitha PNG Avatar & Label */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="relative shrink-0">
              <img
                src="/dr-anahitha.png"
                alt="Dr. Anahitha"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover border-2 border-lavender shadow-sm shrink-0"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <span className="font-serif font-bold text-xs sm:text-base text-plum truncate shrink-0">Dr. Anahitha</span>
                {/* Prominent Label: AI Companion, not a doctor */}
                <span className="hidden md:inline-block text-[10px] sm:text-[11px] font-semibold bg-blush/90 text-plum px-2 sm:px-2.5 py-0.5 rounded-full border border-rose/40 whitespace-nowrap shrink-0">
                  AI Companion, not a doctor
                </span>
                {isEmergencyMode && (
                  <span className="hidden sm:inline-block text-[11px] font-bold bg-red-50 text-emergency-red px-2.5 py-0.5 rounded-full border border-emergency-red/30 whitespace-nowrap">
                    Emergency Guest Mode
                  </span>
                )}
              </div>
              <div className="text-[9px] sm:text-[11px] text-plum/60 font-medium truncate">
                Sanctuary Consultation • English Only
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls: Reset, Auth/Dashboard, & Permanent Call 112 */}
        <div className="flex items-center space-x-1 sm:space-x-3 shrink-0">
          {isEmergencyMode ? (
            <Link
              to="/chat"
              className="p-1.5 sm:p-2 rounded-xl text-plum/70 hover:text-plum hover:bg-lavender-light/50 transition-colors text-xs font-semibold whitespace-nowrap shrink-0"
            >
              General Chat
            </Link>
          ) : user ? (
            <Link
              to="/dashboard"
              className="p-1.5 sm:p-2 rounded-xl text-plum/70 hover:text-plum hover:bg-lavender-light/50 transition-colors text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              className="p-1.5 sm:p-2 rounded-xl text-plum/70 hover:text-plum hover:bg-lavender-light/50 transition-colors text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Log In
            </Link>
          )}

          <button
            onClick={handleResetChat}
            className="btn-interactive p-1.5 sm:p-2 rounded-xl text-plum/60 hover:text-plum hover:bg-lavender-light/50 transition-colors text-xs flex items-center space-x-1 shrink-0 min-h-[38px] sm:min-h-[44px]"
            title="Start fresh conversation"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline font-medium">Reset</span>
          </button>

          {/* Permanent Call 112 Button */}
          <a
            href="tel:112"
            className="btn-interactive flex items-center space-x-1 sm:space-x-1.5 bg-emergency-red text-white text-xs font-bold px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full shadow-md hover:bg-red-700 transition-all active:scale-95 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[44px]"
            aria-label="Call 112"
          >
            <PhoneCall className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Call 112</span>
          </a>
        </div>
      </header>

      {/* 24/7 Emergency Assistance Mode Banner when on emergency route */}
      {isEmergencyMode && (
        <div className="relative z-20 bg-red-50/95 backdrop-blur-md border-b border-emergency-red/30 px-4 py-2 sm:py-2.5 shrink-0 pointer-events-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emergency-red text-white flex items-center justify-center shrink-0">
                <PhoneCall className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <span className="font-bold text-emergency-red block text-xs sm:text-sm">24/7 Emergency Assistance Mode</span>
                <span className="text-plum/80 font-medium text-[11px] sm:text-xs">
                  Private &amp; unrecorded guest session. No login or signup required. In a life-threatening crisis, dial 112 directly.
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto">
              <a
                href="tel:112"
                className="flex-1 sm:flex-none text-center px-4 py-1.5 sm:py-2 rounded-xl bg-emergency-red text-white font-bold text-xs shadow hover:bg-red-700 transition-colors flex items-center justify-center space-x-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call 112 Now</span>
              </a>
              <Link
                to="/emergency"
                className="flex-1 sm:flex-none text-center px-3 py-1.5 sm:py-2 rounded-xl border border-plum/20 bg-white text-plum/80 font-medium text-xs hover:bg-lavender-light/40 transition-colors"
              >
                First-Aid Guides
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Disclaimers & Safety Strip */}
      <div className="relative z-20 bg-lavender-light/50 backdrop-blur-xs border-b border-lavender/40 px-4 py-1.5 text-center shrink-0 pointer-events-auto">
        <p className="text-[11px] text-plum/80 font-medium">
          Educational guidance only • Not a substitute for professional medical care • In an emergency, dial 112
        </p>
      </div>

      {/* Spatial Stage & Main Consultation Workspace */}
      <div className="relative z-10 flex-grow w-full max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-1 sm:py-2 lg:py-4 flex flex-col lg:flex-row gap-2 sm:gap-3 lg:gap-8 pointer-events-none overflow-hidden min-h-0">
        {/* Mobile & Tablet Solarium Viewing Window (top 28-32% of workspace, < 1024px) */}
        <div className="lg:hidden shrink-0 h-[26vh] sm:h-[30vh] w-full flex flex-col justify-between p-2 pointer-events-none select-none">
          {/* Top minimal status badge */}
          <div className="flex items-center justify-between pointer-events-auto">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-lavender/60 shadow-xs text-[11px] font-semibold text-plum">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sanctuary Atrium • 3D Stage</span>
            </div>
            <AnimatePresence>
              {pedestalFeedback && (
                <motion.div
                  key="mobile-pedestal-feedback"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.9, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="px-2.5 py-1 rounded-full bg-plum/90 backdrop-blur-md text-white text-[10px] font-medium shadow-md flex items-center space-x-1 animate-subtle-pulse"
                >
                  <Sparkles className="w-3 h-3 text-rose" />
                  <span>Resonance Active</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive touch guidance pill */}
          <div className="text-center pointer-events-none pb-0.5">
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-white/75 backdrop-blur-md border border-lavender/40 text-[10px] font-medium text-plum/70 shadow-2xs">
              <span className="text-rose text-[9px]">✦</span>
              <span>Tap pedestal or holographic rings to interact</span>
            </span>
          </div>
        </div>

        {/* Left Column (Desktop Solarium Sightline & Biophilic Ambient Cards) */}
        <div className="hidden lg:flex flex-col justify-between flex-1 pointer-events-none pb-2 select-none min-h-0">
          {/* Top minimal translucent floating badge */}
          <div className="space-y-2 pointer-events-auto">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-lavender/60 shadow-xs text-xs font-semibold text-plum">
              <Sparkles className="w-3.5 h-3.5 text-rose" />
              <span>Sanctuary Solarium • Biophilic Atrium</span>
            </div>
          </div>

          {/* Bottom Diagnostic Feedback & Guidance */}
          <div className="pointer-events-auto space-y-2 max-w-sm">
            <AnimatePresence>
              {pedestalFeedback && (
                <motion.div
                  key="desktop-pedestal-feedback"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.95, y: 4 }}
                  transition={{ duration: 0.25 }}
                  className="p-3 rounded-2xl bg-plum/90 backdrop-blur-md text-white border border-rose/30 shadow-xl text-xs font-medium flex items-center space-x-2.5 animate-subtle-pulse"
                >
                  <Sparkles className="w-4 h-4 text-rose" />
                  <span>Harmonic diagnostic resonance active in Solarium</span>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-lavender/50 text-[11px] font-medium text-plum/75 shadow-xs">
              <span className="text-rose font-bold">✦</span>
              <span>Interactive 3D Solarium: Diagnostic Pedestal &amp; Holographic Rings</span>
            </div>
          </div>
        </div>

        {/* Right Column / Mobile Lower Sheet (The Consultation Console) */}
        <main className="pointer-events-auto flex flex-col w-full lg:w-[480px] xl:w-[540px] 2xl:w-[580px] flex-1 lg:h-full lg:max-h-full rounded-t-3xl lg:rounded-3xl bg-white/88 backdrop-blur-xl border border-lavender/70 shadow-2xl overflow-hidden min-h-0">
          {/* 2) Five Mode Chips */}
          <nav aria-label="Conversation modes" className="bg-[#FAF8FD]/95 border-b border-lavender/50 px-3 sm:px-4 py-2 overflow-x-auto shrink-0">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-plum/50 shrink-0 mr-1">
                Mode:
              </span>
              {MODES.map((mode) => {
                const Icon = mode.icon
                const isActive = activeMode === mode.id

                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setActiveMode(mode.id)}
                    aria-label={`Switch to ${mode.label} mode`}
                    className={`relative px-3 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plum btn-interactive ${
                      isActive
                        ? 'text-white shadow-sm'
                        : 'bg-white text-plum/80 border border-lavender hover:bg-lavender-light/50'
                    }`}
                    aria-pressed={isActive}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={shouldReduceMotion ? undefined : 'activeModePill'}
                        className="absolute inset-0 bg-plum rounded-full ring-2 ring-plum/20 -z-10"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      />
                    )}
                    <Icon className={`w-3.5 h-3.5 relative z-10 ${isActive ? 'text-rose' : 'text-plum/70'}`} />
                    <span className="relative z-10">{mode.label}</span>
                  </button>
                )
              })}
            </div>
          </nav>

          {/* Main Chat Stream */}
          <div className="flex-grow space-y-3 sm:space-y-4 overflow-y-auto p-3.5 sm:p-5 min-h-0">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user'
              const isError = msg.isError

              return (
                <motion.div
                  key={msg.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex items-start space-x-2.5 sm:space-x-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-plum flex items-center justify-center text-white shrink-0 shadow-sm mt-1">
                      <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose" />
                    </div>
                  )}

                  <div className={`max-w-xl space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                    {/* 3) Emergency Interception Card */}
                    {msg.isEmergency ? (
                      <div
                        data-testid="emergency-card"
                        className="p-4 sm:p-5 rounded-2xl bg-red-50 border-2 border-emergency-red text-plum shadow-md space-y-3"
                      >
                        <div className="flex items-center space-x-2 text-emergency-red font-bold text-xs uppercase tracking-wide">
                          <AlertTriangle className="w-4 h-4 fill-current shrink-0" />
                          <span>Emergency Assistance Recommended</span>
                        </div>

                        <p className="text-sm font-semibold leading-relaxed text-plum">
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

                        <p className="text-[11px] text-plum/70 italic pt-1">
                          Outside India? Dial your local emergency number. ANAHITHA cannot contact emergency services or dispatch help for you.
                        </p>
                      </div>
                    ) : isError ? (
                      /* 5) Error & Retry State */
                      <div
                        data-testid="error-card"
                        className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-plum shadow-xs space-y-3"
                      >
                        <div className="flex items-center space-x-2 text-amber-800 font-semibold text-xs">
                          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
                          <span>Connection Notice</span>
                        </div>

                        <p className="text-xs text-plum/90 leading-relaxed">
                          {msg.text}
                        </p>

                        <div className="p-2.5 rounded-xl bg-white/80 border border-amber-200 text-[11px] text-plum/80 flex items-center justify-between gap-2">
                          <span>For urgent health issues, please dial <strong>112</strong> immediately.</span>
                          <a href="tel:112" className="text-emergency-red font-bold underline shrink-0">
                            Call 112
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRetry(msg.failedMessage, msg.failedMode)}
                          className="btn-interactive inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-plum text-white text-xs font-semibold shadow hover:bg-plum/90 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-rose" />
                          <span>Retry</span>
                        </button>
                      </div>
                    ) : (
                      /* 4) Standard Message Bubble with ReactMarkdown for Assistant */
                      <div
                        className={`p-3.5 sm:p-4 rounded-2xl text-sm leading-relaxed shadow-xs ${
                          isUser
                            ? 'bg-blush/80 border border-rose/30 text-plum rounded-tr-sm ml-6 sm:ml-8'
                            : 'bg-white border border-lavender text-plum rounded-tl-sm mr-6 sm:mr-8'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          <div className="markdown-content text-plum leading-relaxed space-y-2">
                            <ReactMarkdown
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1 last:mb-0">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1 last:mb-0">{children}</ol>,
                                li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                                strong: ({ children }) => <strong className="font-semibold text-plum">{children}</strong>,
                              }}
                            >
                              {msg.text}
                            </ReactMarkdown>

                            {/* Retrieved Trusted Sources Citation Pills */}
                            {msg.sources && msg.sources.length > 0 && (
                              <div data-testid="trusted-sources-container" className="pt-2 mt-2 border-t border-lavender/40 space-y-1.5">
                                <p className="text-[11px] font-semibold text-plum/70 flex items-center space-x-1">
                                  <BookOpen className="w-3 h-3 text-rose" />
                                  <span>Trusted Health Sources:</span>
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {msg.sources.map((src, sIdx) => (
                                    <a
                                      key={sIdx}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center space-x-1 text-[11px] font-medium text-plum bg-lavender-light/70 hover:bg-lavender px-2.5 py-1 rounded-full border border-lavender/80 transition-colors shadow-2xs"
                                      title={`${src.title} (${src.publisher})`}
                                    >
                                      <span>{src.title}</span>
                                      <ExternalLink className="w-2.5 h-2.5 text-plum/50" />
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className={`flex items-center space-x-2 text-[10px] text-plum/50 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <span>{msg.timestamp}</span>
                      {msg.mode && (
                        <span className="capitalize bg-lavender-light/50 px-1.5 py-0.5 rounded text-plum/60 font-medium">
                          {MODES.find((m) => m.id === msg.mode)?.label || msg.mode}
                        </span>
                      )}
                    </div>
                  </div>

                  {isUser && (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-lavender-light flex items-center justify-center text-plum shrink-0 shadow-sm mt-1">
                      <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  )}
                </motion.div>
              )
            })}

            {/* 4) Typing Indicator & >5s Wait Warning */}
            <AnimatePresence>
              {isThinking && (
                <motion.div
                  key="typing-indicator"
                  data-testid="typing-indicator"
                  aria-live="polite"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    shouldReduceMotion || (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test')
                      ? undefined
                      : { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.16 } }
                  }
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start space-x-3"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-plum flex items-center justify-center text-white shrink-0 shadow-sm mt-1">
                    <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white border border-lavender text-plum shadow-xs space-y-2 max-w-sm">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-plum/80 font-medium">Dr. Anahitha is formulating guidance</span>
                      <span className="flex space-x-1 items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-plum/60 animate-typing-dot" />
                        <span className="w-1.5 h-1.5 rounded-full bg-plum/60 animate-typing-dot [animation-delay:200ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-plum/60 animate-typing-dot [animation-delay:400ms]" />
                      </span>
                    </div>

                    {waitDuration >= 5 && (
                      <p data-testid="slow-warning" className="text-xs text-plum/70 italic font-medium pt-1 border-t border-lavender/30">
                        Still thinking, this can take up to 15 seconds.
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Suggestion Chips when only welcome message is present */}
            {messages.length === 1 && !isThinking && (
              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-plum/60 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-rose" />
                  <span>Suggested topics to explore:</span>
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {STARTER_PROMPTS.map((prompt, idx) => (
                    <motion.button
                      key={idx}
                      type="button"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: shouldReduceMotion ? 0 : idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={() => {
                        setActiveMode(prompt.mode)
                        handleSendMessage(prompt.text, prompt.mode)
                      }}
                      className="btn-interactive p-3 rounded-2xl bg-white border border-lavender hover:bg-blush/40 hover:border-rose/30 transition-all text-left text-xs font-medium text-plum shadow-xs group"
                    >
                      <span className="block text-[10px] uppercase font-bold text-plum/50 group-hover:text-plum mb-0.5">
                        {MODES.find((m) => m.id === prompt.mode)?.label}
                      </span>
                      <span>{prompt.text}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* 1) Sticky Input Composer with Mic & 1000-character Counter */}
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
                  className="flex items-center space-x-2 px-3.5 py-2.5 bg-blush/80 rounded-xl mb-2 text-xs font-semibold text-plum border border-rose/40 animate-pulse shadow-xs"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emergency-red animate-ping" />
                  <Mic className="w-4 h-4 text-emergency-red shrink-0" />
                  <span>Listening... speak clearly in English</span>
                  <button
                    type="button"
                    onClick={stopListening}
                    className="ml-auto text-[11px] font-bold underline text-plum hover:text-emergency-red btn-interactive"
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
                  className="flex items-center justify-between px-3.5 py-2 bg-amber-50 rounded-xl mb-2 text-xs text-amber-900 border border-amber-300 shadow-xs"
                >
                  <span>{speechError}</span>
                  <button
                    type="button"
                    onClick={() => setSpeechError(null)}
                    className="text-amber-800 font-bold ml-2 text-sm hover:text-plum btn-interactive"
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendMessage()
              }}
              className="rounded-2xl bg-[#FAF8FD] border border-lavender shadow-sm p-1.5 sm:p-2 focus-within:border-plum/50 focus-within:ring-2 focus-within:ring-lavender transition-all"
            >
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  maxLength={1000}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={`Ask Dr. Anahitha in ${MODES.find((m) => m.id === activeMode)?.label} mode...`}
                  className="flex-grow bg-transparent px-2.5 sm:px-3 py-2 text-sm text-plum placeholder-plum/60 focus:outline-none min-w-0"
                  aria-label="Message Dr. Anahitha"
                />

                {/* Web Speech API Mic Button */}
                {isSpeechRecognitionSupported ? (
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    disabled={isThinking}
                    data-testid="mic-button"
                    className={`btn-interactive p-2.5 sm:p-3 rounded-xl transition-all shrink-0 shadow-sm min-w-[42px] min-h-[42px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plum ${
                      isListening
                        ? 'bg-emergency-red text-white hover:bg-red-700 animate-pulse'
                        : 'bg-lavender-light text-plum hover:bg-lavender hover:text-plum'
                    }`}
                    aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
                    title={isListening ? 'Stop microphone' : 'Voice input (English only)'}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4 text-white" />
                    ) : (
                      <Mic className="w-4 h-4 text-plum" />
                    )}
                  </button>
                ) : null}

                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isThinking}
                  className="btn-interactive p-2.5 sm:p-3 rounded-xl bg-plum text-white hover:bg-plum/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0 shadow-sm min-w-[42px] min-h-[42px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plum"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4 text-rose" />
                </button>
              </div>

              {/* Browser Unsupported Note */}
              {!isSpeechRecognitionSupported && (
                <div
                  data-testid="voice-unsupported-note"
                  className="text-[11px] text-plum/70 italic px-1 pt-1.5"
                >
                  Voice input isn't supported in this browser, but you can always type.
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-2.5 sm:px-3 pt-1.5 text-[10px] text-plum/70 border-t border-lavender/30 mt-1.5">
                <div className="truncate">
                  <span>Mode: <strong>{MODES.find((m) => m.id === activeMode)?.label}</strong> — {MODES.find((m) => m.id === activeMode)?.desc}</span>
                </div>
                <div className="shrink-0 self-end sm:self-auto">
                  <span className={inputMessage.length >= 950 ? 'text-emergency-red font-bold' : ''}>
                    {inputMessage.length}/1000
                  </span>
                </div>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  )
}

