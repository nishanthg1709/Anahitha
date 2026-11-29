import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Sparkles,
  Bot,
  PhoneCall,
  Link as LinkIcon,
} from 'lucide-react'
import {
  detectEmergency,
  CRISIS_CARING_MESSAGE,
  EMERGENCY_SERIOUS_GUIDANCE,
} from '../utils/emergencyDetector'
import { useAuth } from '../hooks/useAuth'
import { getApiUrl } from '../lib/api'
import EmergencyModal from '../components/EmergencyModal'

// Modular Phase 4 Chat Subcomponents
import ChatHeader from '../components/chat/ChatHeader'
import ChatSidebar from '../components/chat/ChatSidebar'
import ChatGuidanceSidebar from '../components/chat/ChatGuidanceSidebar'
import ChatModes, { MODES } from '../components/chat/ChatModes'
import ChatWelcome from '../components/chat/ChatWelcome'
import ChatMessageItem from '../components/chat/ChatMessageItem'
import ChatComposer from '../components/chat/ChatComposer'
import DeleteConfirmModal from '../components/chat/DeleteConfirmModal'

function generateMessageId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random()}`
}

export default function ChatPage({ initialEmergencyMode = false }) {
  const shouldReduceMotion = useReducedMotion()
  const { session, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const isEmergencyMode =
    initialEmergencyMode ||
    location.pathname === '/emergency-chat' ||
    new URLSearchParams(location.search).get('emergency') === 'true'

  const [activeMode, setActiveMode] = useState('chat')
  const [inputMessage, setInputMessage] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [waitDuration, setWaitDuration] = useState(0)
  const [conversationId, setConversationId] = useState(null)

  // Drawer & Sidebar Layout States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isGuidanceOpen, setIsGuidanceOpen] = useState(false)
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  // Authenticated Conversation History State
  const [conversations, setConversations] = useState([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [historyError, setHistoryError] = useState(null)
  const [deleteModalConv, setDeleteModalConv] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Voice state (Speech-to-Text via Web Speech API)
  const [isListening, setIsListening] = useState(false)
  const [speechError, setSpeechError] = useState(null)
  const isSpeechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  const recognitionRef = useRef(null)
  const chatEndRef = useRef(null)

  // Welcome Messages
  const createWelcomeMessage = useCallback(() => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    if (isEmergencyMode) {
      return {
        id: 'welcome-emergency',
        sender: 'anahitha',
        mode: 'chat',
        text: "Hello, I am Dr. Anahitha. You are in 24/7 Emergency Guidance Mode. This is a private, unrecorded guest session — no login or signup is required. If you or someone nearby is experiencing a life-threatening crisis (such as sudden chest pressure, stroke symptoms, difficulty breathing, poisoning, or thoughts of self-harm), please dial 112 immediately. What symptoms or emergency questions can I help you understand right now?",
        isEmergency: false,
        timestamp,
      }
    }
    return {
      id: 'welcome',
      sender: 'anahitha',
      mode: 'chat',
      text: "Hello, I am Dr. Anahitha. I am an educational AI companion designed to help you organize notes about symptoms, understand everyday health topics in simple English, and build mindful wellness routines. How can I support you today?",
      isEmergency: false,
      timestamp,
    }
  }, [isEmergencyMode])

  const [messages, setMessages] = useState(() => [createWelcomeMessage()])

  // Load Authenticated Conversation History
  const loadHistory = useCallback(async () => {
    if (!user || !session?.access_token) {
      setConversations([])
      return
    }

    setIsLoadingHistory(true)
    setHistoryError(null)
    try {
      const response = await fetch(getApiUrl('/api/chat/history'), {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
      })
      if (!response.ok) {
        throw new Error('Unable to load history')
      }
      const data = await response.json()
      setConversations(data.conversations || [])
    } catch (err) {
      setHistoryError(err.message || 'Could not load conversation history.')
    } finally {
      setIsLoadingHistory(false)
    }
  }, [user, session?.access_token])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  // Scroll to bottom when messages or thinking state updates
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

  // Web Speech API Handlers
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

  // Send Message Workflow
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

      // For authenticated sessions, persist emergency turn to backend in background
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
              loadHistory()
            }
          })
          .catch(() => {
            // Background persistence failure must never disrupt emergency guidance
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
        // Refresh history list so the new conversation appears in the sidebar
        loadHistory()
      }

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

  // Handle transferred initial message from landing page direct chat composer
  const initialTransferredMessage = location.state?.initialMessage
  const hasConsumedInitialMessageRef = useRef(false)

  useEffect(() => {
    if (initialTransferredMessage && !hasConsumedInitialMessageRef.current && !isThinking) {
      hasConsumedInitialMessageRef.current = true

      // Clean up React Router location state via router navigation so location.state remains
      // consistent across React Router context and browser session history
      const nextState = { ...location.state }
      delete nextState.initialMessage
      navigate(
        { pathname: location.pathname, search: location.search, hash: location.hash },
        { replace: true, state: Object.keys(nextState).length > 0 ? nextState : undefined }
      )

      handleSendMessage(initialTransferredMessage)
    }
  }, [initialTransferredMessage])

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

  // Conversation Selection from Sidebar
  const handleSelectConversation = (conv) => {
    const rawMsgs = conv.messages || []
    if (rawMsgs.length > 0) {
      const loaded = rawMsgs.map((m, idx) => ({
        id: m.id || `hist-${conv.id}-${idx}`,
        sender: m.sender === 'user' || m.role === 'user' ? 'user' : 'anahitha',
        mode: conv.mode || 'chat',
        text: m.content,
        isEmergency: Boolean(m.is_emergency),
        timestamp: m.created_at
          ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '',
      }))
      setMessages(loaded)
    } else {
      setMessages([createWelcomeMessage()])
    }
    setConversationId(conv.id)
    if (conv.mode) {
      setActiveMode(conv.mode)
    }
  }

  // Conversation Deletion from Sidebar
  const handleConfirmDelete = async () => {
    if (!deleteModalConv || isDeleting) return
    setIsDeleting(true)
    try {
      const token = session?.access_token || ''
      const res = await fetch(getApiUrl(`/api/chat/conversations/${deleteModalConv.id}`), {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })
      if (!res.ok) {
        throw new Error('Failed to delete')
      }
      setConversations((prev) => prev.filter((c) => c.id !== deleteModalConv.id))
      if (conversationId === deleteModalConv.id) {
        handleResetChat()
      }
      setDeleteModalConv(null)
    } catch {
      // Keep modal open or show error
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-primary-bg text-text-main font-sans flex flex-col relative overflow-hidden selection:bg-lavender selection:text-deep-plum">
      {/* 2D Ambient Clinical Background Tint */}
      <div
        className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
        data-testid="chat-stage-container"
      >
        <div className="absolute -top-[15%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-lavender/30 blur-3xl" />
        <div className="absolute top-[35%] -right-[15%] w-[45vw] h-[45vw] rounded-full bg-secondary-bg/60 blur-3xl" />
      </div>

      {/* Top Header */}
      <ChatHeader
        isEmergencyMode={isEmergencyMode}
        user={user}
        onResetChat={handleResetChat}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onToggleGuidance={() => setIsGuidanceOpen((prev) => !prev)}
        isGuidanceOpen={isGuidanceOpen}
      />

      {/* 24/7 Emergency Assistance Mode Banner when on emergency route */}
      {isEmergencyMode && (
        <div className="relative z-20 bg-red-50/95 backdrop-blur-md border-b border-emergency-red/30 px-4 py-2 sm:py-2.5 shrink-0 pointer-events-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emergency-red text-white flex items-center justify-center shrink-0">
                <PhoneCall className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <span className="font-bold text-emergency-red block text-xs sm:text-sm">
                  24/7 Emergency Assistance Mode
                </span>
                <span className="text-text-secondary font-medium text-[11px] sm:text-xs">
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
            </div>
          </div>
        </div>
      )}

      {/* Disclaimers & Safety Strip */}
      <div className="relative z-20 bg-secondary-bg/60 backdrop-blur-xs border-b border-lavender/40 px-4 py-1.5 text-center shrink-0 pointer-events-auto">
        <p className="text-[11px] text-text-secondary font-medium">
          Educational guidance only • Not a substitute for professional medical care • In an emergency, dial 112
        </p>
      </div>

      {/* Main 3-Area Layout Workspace */}
      <div className="relative z-10 flex-grow w-full max-w-[1600px] mx-auto flex flex-row pointer-events-auto overflow-hidden min-h-0">
        {/* Left Sidebar: Conversation History & Account Navigation */}
        <ChatSidebar
          isEmergencyMode={isEmergencyMode}
          user={user}
          session={session}
          conversations={conversations}
          activeConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
          onNewConsultation={handleResetChat}
          onOpenDeleteModal={(conv) => setDeleteModalConv(conv)}
          isLoadingHistory={isLoadingHistory}
          historyError={historyError}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onOpenEmergencyModal={() => setIsEmergencyModalOpen(true)}
        />

        {/* Central Chat Consultation Console */}
        <main className="flex flex-col flex-1 h-full max-h-full bg-white/90 backdrop-blur-xl border-x border-lavender/60 overflow-hidden min-h-0">
          {/* Consultation Focus Modes Bar */}
          <ChatModes
            activeMode={activeMode}
            onSelectMode={(modeId) => setActiveMode(modeId)}
          />

          {/* Main Chat Stream Container */}
          <div className="flex-grow space-y-3 sm:space-y-4 overflow-y-auto p-3.5 sm:p-5 min-h-0">
            {messages.map((msg) => (
              <ChatMessageItem
                key={msg.id}
                msg={msg}
                onRetry={handleRetry}
              />
            ))}

            {/* Typing Indicator & 5s Delay Warning */}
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
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-violet flex items-center justify-center text-white shrink-0 shadow-2xs mt-1">
                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white border border-lavender text-deep-plum shadow-xs space-y-2 max-w-sm">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-text-secondary font-medium">
                        Dr. Anahitha is formulating guidance
                      </span>
                      <span className="flex space-x-1 items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-violet/60 animate-typing-dot" />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-violet/60 animate-typing-dot [animation-delay:200ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-violet/60 animate-typing-dot [animation-delay:400ms]" />
                      </span>
                    </div>

                    {waitDuration >= 5 && (
                      <p
                        data-testid="slow-warning"
                        className="text-xs text-text-secondary italic font-medium pt-1 border-t border-lavender/40"
                      >
                        Still thinking, this can take up to 15 seconds.
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* New Consultation Welcome Experience with 4 Suggested Prompts */}
            {messages.length === 1 && !isThinking && (
              <ChatWelcome
                onSelectPrompt={(promptText, promptMode) => {
                  setActiveMode(promptMode)
                  handleSendMessage(promptText, promptMode)
                }}
              />
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input Composer Console */}
          <ChatComposer
            inputMessage={inputMessage}
            setInputMessage={setInputMessage}
            onSendMessage={handleSendMessage}
            isThinking={isThinking}
            activeMode={activeMode}
            isListening={isListening}
            onStartListening={startListening}
            onStopListening={stopListening}
            speechError={speechError}
            onDismissSpeechError={() => setSpeechError(null)}
            isSpeechRecognitionSupported={isSpeechRecognitionSupported}
          />
        </main>

        {/* Right Guidance Sidebar */}
        <ChatGuidanceSidebar
          isOpen={isGuidanceOpen}
          onClose={() => setIsGuidanceOpen(false)}
          onOpenEmergencyModal={() => setIsEmergencyModalOpen(true)}
        />
      </div>

      {/* Emergency Modal */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
      />

      {/* Delete Conversation Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteModalConv)}
        onClose={() => setDeleteModalConv(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        conversationTitle={deleteModalConv?.title || deleteModalConv?.mode}
      />
    </div>
  )
}
