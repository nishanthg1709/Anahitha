import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  PhoneCall,
  RotateCcw,
  Sparkles,
  Menu,
  Info,
  ShieldAlert,
} from 'lucide-react'

export default function ChatHeader({
  isEmergencyMode,
  user,
  onResetChat,
  onToggleSidebar,
  onToggleGuidance,
  isGuidanceOpen,
}) {
  return (
    <header className="relative z-30 sticky top-0 bg-white/95 backdrop-blur-xl border-b border-lavender/60 px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between shadow-2xs shrink-0 pointer-events-auto gap-2">
      {/* Left: Mobile Drawer Toggle & Logo Branding */}
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        {/* Mobile Left Sidebar Toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors shrink-0"
          aria-label="Open conversation menu"
          title="Open conversations"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link
          to="/"
          className="btn-interactive p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors shrink-0 min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center"
          title="Back to Landing Page"
          aria-label="Back to Landing Page"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </Link>

        {/* 2D Healthcare Brand Indicator (No Doctor Avatar / Portrait) */}
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="relative shrink-0">
            <div
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-primary-violet to-deep-plum flex items-center justify-center text-white shadow-xs border border-lavender shrink-0"
              aria-label="ANAHITHA AI"
            >
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 border-2 border-white shadow-2xs"
              title="Online and active"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <span className="font-serif font-bold text-xs sm:text-base text-deep-plum truncate shrink-0">
                Dr. Anahitha
              </span>

              {/* Verified Label: AI Companion, not a doctor */}
              <span className="hidden md:inline-block text-[10px] sm:text-[11px] font-semibold bg-secondary-bg text-deep-plum px-2 sm:px-2.5 py-0.5 rounded-full border border-lavender whitespace-nowrap shrink-0">
                AI Companion, not a doctor
              </span>

              {isEmergencyMode && (
                <span className="hidden sm:inline-block text-[11px] font-bold bg-red-50 text-emergency-red px-2.5 py-0.5 rounded-full border border-emergency-red/30 whitespace-nowrap">
                  Emergency Guest Mode
                </span>
              )}
            </div>
            <div className="text-[9px] sm:text-[11px] text-text-secondary font-medium truncate">
              Healthcare AI Assistant • English Only
            </div>
          </div>
        </div>
      </div>

      {/* Right Action Controls: Reset, Auth/Dashboard, Call 112, Guidance Toggle */}
      <div className="flex items-center space-x-1 sm:space-x-2.5 shrink-0">
        {/* Navigation / Auth */}
        {isEmergencyMode ? (
          <Link
            to="/chat"
            className="p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors text-xs font-semibold whitespace-nowrap shrink-0 hidden sm:inline-block"
          >
            General Chat
          </Link>
        ) : user ? (
          <Link
            to="/dashboard"
            className="p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors text-xs font-semibold whitespace-nowrap shrink-0 hidden sm:inline-block"
          >
            Dashboard
          </Link>
        ) : (
          <Link
            to="/login"
            className="p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors text-xs font-semibold whitespace-nowrap shrink-0 hidden sm:inline-block"
          >
            Log In
          </Link>
        )}

        {/* Start Fresh Consultation Button */}
        <button
          type="button"
          onClick={onResetChat}
          className="btn-interactive p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-deep-plum hover:bg-secondary-bg transition-colors text-xs flex items-center space-x-1 shrink-0 min-h-[38px] sm:min-h-[44px]"
          title="Start fresh consultation"
          aria-label="Start fresh consultation"
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline font-medium">New</span>
        </button>

        {/* Right Guidance Toggle Button */}
        <button
          type="button"
          onClick={onToggleGuidance}
          className={`btn-interactive p-1.5 sm:p-2 rounded-xl transition-colors text-xs flex items-center space-x-1 shrink-0 min-h-[38px] sm:min-h-[44px] ${
            isGuidanceOpen
              ? 'bg-secondary-bg text-primary-violet border border-lavender font-semibold'
              : 'text-text-secondary hover:text-deep-plum hover:bg-secondary-bg'
          }`}
          title="Toggle Guidance Panel"
          aria-label="Toggle healthcare guidance panel"
          aria-pressed={isGuidanceOpen}
        >
          <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden xl:inline font-medium">Guidance</span>
        </button>

        {/* Permanent Call 112 Emergency Button */}
        <a
          href="tel:112"
          className="btn-interactive flex items-center space-x-1 sm:space-x-1.5 bg-emergency-red text-white text-xs font-bold px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full shadow-xs hover:bg-red-700 transition-all active:scale-95 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[44px]"
          aria-label="Call 112"
        >
          <PhoneCall className="w-3.5 h-3.5 fill-current shrink-0" />
          <span>Call 112</span>
        </a>
      </div>
    </header>
  )
}
