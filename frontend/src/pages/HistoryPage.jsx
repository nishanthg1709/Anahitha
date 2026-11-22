import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock,
  ArrowLeft,
  MessageSquare,
  ShieldCheck,
  PhoneCall,
  Trash2,
  ChevronDown,
  ChevronUp,
  Bot,
  User,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getApiUrl } from '../lib/api'

export default function HistoryPage() {
  const { session } = useAuth()
  const [historyData, setHistoryData] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let ignore = false
    const loadHistory = async () => {
      try {
        const token = session?.access_token || ''
        const response = await fetch(getApiUrl('/api/chat/history'), {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          throw new Error('Unable to retrieve conversation history. Please try again.')
        }

        const data = await response.json()
        if (!ignore) {
          setHistoryData(data.conversations || [])
          setErrorMsg(null)
        }
      } catch (err) {
        if (!ignore) {
          setErrorMsg(err.message || 'Could not load conversation history.')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadHistory()
    return () => {
      ignore = true
    }
  }, [session])

  const handleDeleteConversation = async (conversationId) => {
    if (!window.confirm('Are you sure you want to delete this conversation? This action cannot be undone.')) {
      return
    }

    setDeletingId(conversationId)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const token = session?.access_token || ''
      const response = await fetch(getApiUrl(`/api/chat/conversations/${conversationId}`), {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Delete operation failed. Please try again.')
      }

      setHistoryData((prev) => prev.filter((c) => c.id !== conversationId))
      setSuccessMsg('Conversation successfully deleted.')
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err) {
      setErrorMsg(err.message || 'Could not delete conversation.')
    } finally {
      setDeletingId(null)
    }
  }

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="min-h-screen bg-[#FAF8FD] text-plum font-sans flex flex-col justify-between">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-lavender/60 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3">
          <Link
            to="/dashboard"
            className="p-2 rounded-xl text-plum/70 hover:text-plum hover:bg-lavender-light/60 transition-colors"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-plum" />
            <h1 className="font-serif font-bold text-lg text-plum">Conversation History</h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/chat"
            className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-plum text-white hover:bg-plum/90 transition-colors"
          >
            New Chat
          </Link>

          <a
            href="tel:112"
            className="bg-emergency-red text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow hover:bg-red-700 transition-colors flex items-center space-x-1"
          >
            <PhoneCall className="w-3 h-3 fill-current" />
            <span>Call 112</span>
          </a>
        </div>
      </header>

      {/* Main Stream */}
      <main className="max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-6 flex-grow">
        <div className="p-4 rounded-2xl bg-white border border-lavender/60 text-xs text-plum/80 flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Isolated to your account via Supabase Row Level Security (RLS).</span>
          </div>
          <span className="text-[10px] text-plum/70 bg-lavender-light px-2.5 py-1 rounded-full font-medium">
            Private Storage
          </span>
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center space-x-2" role="status">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-emergency-red/30 text-emergency-red text-xs space-y-1" role="alert">
            <p className="font-semibold">Notice</p>
            <p>{errorMsg}</p>
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-live="polite">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-lavender/60 p-5 shadow-xs animate-pulse space-y-3">
                <div className="h-4 bg-lavender-light/70 rounded w-1/3" />
                <div className="h-3 bg-lavender-light/40 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : historyData.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-lavender/60 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-lavender-light text-plum flex items-center justify-center mx-auto">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h2 className="font-serif font-bold text-lg text-plum">No Saved Conversations Yet</h2>
            <p className="text-xs text-plum/70 max-w-sm mx-auto">
              Conversations you have while logged in will be safely recorded here for your review.
            </p>
            <div className="pt-2">
              <Link
                to="/chat"
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-plum text-white text-xs font-semibold shadow hover:bg-plum/90 transition-colors"
              >
                <span>Start a Conversation</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {historyData.map((conv) => {
              const isExpanded = expandedId === conv.id
              const messageCount = conv.messages ? conv.messages.length : 0

              return (
                <div
                  key={conv.id}
                  className="bg-white rounded-2xl border border-lavender/60 p-5 shadow-xs space-y-3 transition-all"
                >
                  <div className="flex items-center justify-between border-b border-lavender/40 pb-3 gap-2">
                    <div className="flex items-center space-x-2 flex-grow min-w-0">
                      <span className="font-semibold text-sm text-plum truncate">{conv.title || 'Conversation'}</span>
                      <span className="text-[10px] uppercase font-bold bg-lavender-light px-2 py-0.5 rounded text-plum/70 shrink-0">
                        {conv.mode || 'chat'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="text-[11px] text-plum/50 hidden sm:inline">
                        {new Date(conv.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>

                      {/* Open / Toggle View Button */}
                      <button
                        type="button"
                        onClick={() => toggleExpand(conv.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-lavender-light/60 hover:bg-lavender-light text-plum flex items-center space-x-1 cursor-pointer"
                        aria-label={isExpanded ? 'Collapse conversation' : 'Open conversation'}
                      >
                        <span>{isExpanded ? 'Close' : `Open (${messageCount})`}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {/* Delete Conversation Button */}
                      <button
                        type="button"
                        disabled={deletingId === conv.id}
                        onClick={() => handleDeleteConversation(conv.id)}
                        className="p-1.5 text-xs text-plum/40 hover:text-emergency-red rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete this conversation"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Message View */}
                  {isExpanded && (
                    <div className="space-y-2.5 pt-2 border-t border-lavender/20">
                      {(conv.messages || []).map((m, idx) => {
                        const isUser = m.sender === 'user'
                        return (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl text-xs leading-relaxed ${
                              isUser
                                ? 'bg-blush/60 border border-rose/30 text-plum ml-6'
                                : 'bg-[#FAF8FD] border border-lavender/60 text-plum mr-6'
                            }`}
                          >
                            <div className="flex items-center space-x-1.5 text-[10px] font-bold text-plum/60 mb-1">
                              {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3 text-rose" />}
                              <span>{isUser ? 'You' : 'Dr. Anahitha'}</span>
                            </div>
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center p-4 text-xs text-plum/70 border-t border-lavender/30">
        <p>ANAHITHA — Saved conversations are protected by account Row Level Security (RLS)</p>
      </footer>
    </div>
  )
}
