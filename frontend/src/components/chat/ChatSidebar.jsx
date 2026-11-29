import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  Plus,
  Search,
  MessageSquare,
  Clock,
  Trash2,
  Home,
  User,
  Settings,
  ShieldAlert,
  PhoneCall,
  LogIn,
  LogOut,
  X,
  AlertCircle,
} from 'lucide-react'

export default function ChatSidebar({
  isEmergencyMode = false,
  user,
  session,
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onNewConsultation,
  onOpenDeleteModal,
  isLoadingHistory,
  historyError,
  isOpen,
  onClose,
  onOpenEmergencyModal,
}) {
  const [searchQuery, setSearchQuery] = useState('')

  // Filter conversations in-memory by search query
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations
    const query = searchQuery.toLowerCase().trim()
    return conversations.filter((conv) => {
      const title = (conv.title || conv.mode || '').toLowerCase()
      const firstMsg = (conv.messages?.[0]?.content || '').toLowerCase()
      return title.includes(query) || firstMsg.includes(query)
    })
  }, [conversations, searchQuery])

  const formatDate = (isoString) => {
    if (!isoString) return ''
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
    } catch {
      return ''
    }
  }

  const getConversationTitle = (conv) => {
    if (conv.title && conv.title.trim()) return conv.title
    const firstUserMsg = conv.messages?.find((m) => m.sender === 'user' || m.role === 'user')
    if (firstUserMsg && firstUserMsg.content) {
      return firstUserMsg.content.slice(0, 32) + (firstUserMsg.content.length > 32 ? '...' : '')
    }
    return `${conv.mode ? conv.mode.toUpperCase() : 'General'} Consultation`
  }

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-deep-plum/40 backdrop-blur-2xs z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        aria-label="Conversation History & Navigation"
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 lg:z-auto w-72 sm:w-80 shrink-0 bg-white border-r border-lavender/60 shadow-lg lg:shadow-xs flex flex-col justify-between transition-transform duration-200 ease-in-out select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Header & Brand */}
        <div className="p-4 border-b border-lavender/50 space-y-3">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="flex items-center space-x-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-violet rounded-lg p-1"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary-violet to-deep-plum flex items-center justify-center text-white shadow-2xs group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="font-serif font-bold text-sm tracking-tight text-deep-plum block leading-tight">
                  ANAHITHA
                </span>
                <span className="text-[10px] text-text-secondary font-medium tracking-wide">
                  Healthcare AI
                </span>
              </div>
            </Link>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* New Consultation Action Button */}
          <button
            type="button"
            onClick={() => {
              onNewConsultation()
              onClose?.()
            }}
            className="btn-interactive w-full py-2.5 px-3.5 rounded-xl bg-primary-violet text-white text-xs font-semibold shadow-xs hover:bg-primary-violet/90 transition-all flex items-center justify-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Consultation</span>
          </button>
        </div>

        {/* Middle: Conversation History / Guest Indicator */}
        <div className="flex-grow overflow-y-auto p-3 space-y-3 min-h-0">
          {isEmergencyMode ? (
            /* Emergency Guest Session Indicator */
            <div className="p-4 rounded-2xl bg-red-50 border border-emergency-red/30 shadow-2xs space-y-3 text-left">
              <div className="w-8 h-8 rounded-xl bg-emergency-red text-white flex items-center justify-center shadow-2xs">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-emergency-red">24/7 Emergency Assistance</h4>
                <p className="text-[11px] text-text-secondary leading-relaxed font-normal">
                  Private &amp; unrecorded guest session. No login or signup is required. If facing an acute health crisis, call 112 immediately.
                </p>
              </div>
              <a
                href="tel:112"
                className="btn-interactive w-full py-1.5 px-3 rounded-lg bg-emergency-red text-white text-xs font-bold text-center hover:bg-red-700 transition-colors shadow-2xs block"
              >
                Call 112
              </a>
            </div>
          ) : user ? (
            /* Authenticated User Conversation History */
            <div className="space-y-2">
              <div className="px-1 flex items-center justify-between text-xs text-text-secondary">
                <span className="font-bold uppercase tracking-wider text-[10px]">
                  Saved Consultations
                </span>
                {conversations.length > 0 && (
                  <span className="text-[10px] bg-secondary-bg px-2 py-0.5 rounded-full border border-lavender/50">
                    {conversations.length}
                  </span>
                )}
              </div>

              {/* Search History Input */}
              {conversations.length > 3 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search past chats..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-primary-bg border border-lavender/70 text-xs text-text-main placeholder-text-secondary focus:outline-none focus:border-primary-violet"
                  />
                </div>
              )}

              {/* Loading State */}
              {isLoadingHistory && (
                <div className="p-4 text-center space-y-2">
                  <div className="w-5 h-5 border-2 border-primary-violet border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-text-secondary">Loading history...</p>
                </div>
              )}

              {/* Error State */}
              {historyError && !isLoadingHistory && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center space-x-1 font-semibold">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                    <span>Could not load history</span>
                  </div>
                  <p className="text-[11px] text-amber-800">{historyError}</p>
                </div>
              )}

              {/* Empty State */}
              {!isLoadingHistory && !historyError && conversations.length === 0 && (
                <div className="p-6 rounded-2xl bg-secondary-bg/40 border border-lavender/60 text-center space-y-2">
                  <Clock className="w-6 h-6 text-text-secondary/60 mx-auto" />
                  <h4 className="text-xs font-bold text-deep-plum">No Saved Consultations</h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Your previous conversations will automatically be saved securely to your account.
                  </p>
                </div>
              )}

              {/* Filtered History List */}
              {!isLoadingHistory && (
                <div className="space-y-1">
                  {filteredConversations.map((conv) => {
                    const isActive = activeConversationId === conv.id
                    const title = getConversationTitle(conv)
                    const dateStr = formatDate(conv.created_at)

                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer border ${
                          isActive
                            ? 'bg-secondary-bg border-primary-violet/40 text-deep-plum font-semibold shadow-2xs'
                            : 'hover:bg-primary-bg border-transparent text-text-secondary hover:text-text-main'
                        }`}
                        onClick={() => {
                          onSelectConversation(conv)
                          onClose?.()
                        }}
                      >
                        <div className="flex items-center space-x-2 min-w-0 pr-6">
                          <MessageSquare
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-primary-violet' : 'text-text-secondary/70'
                            }`}
                          />
                          <div className="min-w-0">
                            <span className="block truncate text-xs">{title}</span>
                            {dateStr && (
                              <span className="block text-[10px] text-text-secondary/70 font-normal">
                                {dateStr}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Delete Conversation Action Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenDeleteModal(conv)
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-text-secondary hover:text-emergency-red hover:bg-red-50 transition-all shrink-0"
                          title="Delete this conversation"
                          aria-label={`Delete conversation ${title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Guest User Informational Card */
            <div className="p-4 rounded-2xl bg-secondary-bg/50 border border-lavender shadow-2xs space-y-3 text-left">
              <div className="w-8 h-8 rounded-xl bg-white border border-lavender flex items-center justify-center text-primary-violet shadow-2xs">
                <Clock className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-deep-plum">Guest Session</h4>
                <p className="text-[11px] text-text-secondary leading-relaxed font-normal">
                  You are in an unrecorded, ephemeral session. Guest conversations are never saved to any database. Sign in to preserve your history and access it from any device.
                </p>
              </div>
              <div className="pt-1 flex flex-col gap-1.5">
                <Link
                  to="/login"
                  className="btn-interactive w-full py-1.5 px-3 rounded-lg bg-deep-plum text-white text-xs font-semibold text-center hover:bg-deep-plum/90 transition-colors shadow-2xs"
                >
                  Log In to Save History
                </Link>
                <Link
                  to="/signup"
                  className="w-full py-1 text-[11px] text-text-secondary text-center hover:underline"
                >
                  Create free account
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Bottom: Navigation Links & User Controls */}
        <div className="p-3 border-t border-lavender/50 space-y-1 bg-white">
          <Link
            to="/"
            className="flex items-center space-x-2.5 p-2 rounded-xl text-xs font-medium text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
          >
            <Home className="w-4 h-4 text-primary-violet" />
            <span>Home Landing Page</span>
          </Link>

          {!isEmergencyMode && (
            user ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-2.5 p-2 rounded-xl text-xs font-medium text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
                >
                  <User className="w-4 h-4 text-primary-violet" />
                  <span>My Dashboard</span>
                </Link>
                <Link
                  to="/settings"
                  className="flex items-center space-x-2.5 p-2 rounded-xl text-xs font-medium text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
                >
                  <Settings className="w-4 h-4 text-primary-violet" />
                  <span>Account Settings</span>
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-2.5 p-2 rounded-xl text-xs font-medium text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors"
              >
                <LogIn className="w-4 h-4 text-primary-violet" />
                <span>Sign In / Register</span>
              </Link>
            )
          )}

          <button
            type="button"
            onClick={onOpenEmergencyModal}
            className="w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold text-emergency-red hover:bg-red-50 transition-colors"
          >
            <ShieldAlert className="w-4 h-4 text-emergency-red" />
            <span>Emergency Guidance (112)</span>
          </button>
        </div>
      </aside>
    </>
  )
}
