import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Phone,
  Menu,
  X,
  HeartHandshake,
  User,
  Sparkles,
  MessageSquare,
  FileText,
  ShieldAlert,
  ChevronDown,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export const NAV_SECTIONS = [
  {
    id: 'home',
    name: 'Home',
    href: '/',
    tag: '01 • CLINICAL SANCTUARY',
    heading: 'Clinical Sanctuary',
    description:
      'A calming, human-centered digital healthcare space engineered for educational clarity and patient peace of mind.',
    exploreLabel: 'Explore the Sanctuary',
    accent: 'bg-secondary-bg text-deep-plum border-lavender',
    icon: Sparkles,
  },
  {
    id: 'about',
    name: 'About',
    href: '/about',
    tag: '02 • CLINICAL IDENTITY',
    heading: 'Compassionate Health Discovery',
    description:
      'Learn how Dr. Anahitha bridges medical complexity into empathetic, non-diagnostic educational guidance.',
    exploreLabel: 'Read About ANAHITHA',
    accent: 'bg-secondary-bg text-deep-plum border-lavender',
    icon: HeartHandshake,
  },
  {
    id: 'features',
    name: 'Features',
    href: '/features',
    tag: '03 • CORE CAPABILITIES',
    heading: 'Healthcare Companion Tools',
    description:
      'Multi-turn dialogue, speech-to-text voice recognition, verified clinical references, and doctor visit prep.',
    exploreLabel: 'View All Capabilities',
    accent: 'bg-secondary-bg text-deep-plum border-lavender',
    icon: MessageSquare,
  },
  {
    id: 'how-it-works',
    name: 'How It Works',
    href: '/how-it-works',
    tag: '04 • 3-STEP PIPELINE',
    heading: 'Transparent Clinical Workflow',
    description:
      'From natural symptom inquiry to dual-layer safety triage, evidence retrieval, and structured doctor briefing.',
    exploreLabel: 'Explore 3-Step Process',
    accent: 'bg-soft-mint text-[#14532D] border-soft-mint',
    icon: FileText,
  },
  {
    id: 'safety',
    name: 'Safety',
    href: '/safety',
    tag: '05 • GUARDRAILS & LIMITS',
    heading: 'Clinical Safety & Ethics',
    description:
      'Strict non-diagnostic boundaries, zero prescriptive claims, and instant pre-AI 112 emergency routing.',
    exploreLabel: 'Review Safety Guardrails',
    accent: 'bg-red-50 text-emergency-red border-emergency-red/20',
    icon: ShieldAlert,
  },
]

export default function Navbar({ onOpenEmergency }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [expandedAccordion, setExpandedAccordion] = useState(null)
  const { user } = useAuth()
  const location = useLocation()
  const shouldReduceMotion = useReducedMotion()

  const closeTimeoutRef = useRef(null)
  const headerRef = useRef(null)

  // Clear dropdown timer
  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
  }, [])

  // Schedule dropdown close with gentle buffer
  const scheduleClose = useCallback(() => {
    cancelClose()
    closeTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null)
    }, 140)
  }, [cancelClose])

  const handleLinkMouseEnter = (id) => {
    cancelClose()
    setActiveDropdown(id)
  }

  const handleDropdownMouseEnter = () => {
    cancelClose()
  }

  const handleLinkClick = () => {
    setActiveDropdown(null)
    if (mobileMenuOpen) {
      setMobileMenuOpen(false)
      document.body.style.overflow = ''
    }
  }

  // Outside click to close dropdown
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setActiveDropdown(null)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  // Keyboard Escape key handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeDropdown) {
          setActiveDropdown(null)
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeDropdown, mobileMenuOpen])

  // Prevent background scroll when mobile drawer is open, restoring exact previous inline overflow
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (!mobileMenuOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileMenuOpen])

  const toggleAccordion = (id) => {
    setExpandedAccordion((prev) => (prev === id ? null : id))
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-lavender/60 transition-colors duration-300 shadow-2xs"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 lg:h-20">
          {/* ===============================================================
              A. BRAND IDENTITY (LEFT)
              =============================================================== */}
          <Link
            to="/"
            onClick={handleLinkClick}
            className="flex items-center space-x-2.5 sm:space-x-3 group transition-transform duration-200 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-primary-violet focus-visible:outline-offset-2 rounded-xl shrink-0"
            aria-label="ANAHITHA Home"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-deep-plum flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200 shrink-0">
              <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5 text-rose" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-deep-plum flex items-center space-x-1">
                <span>ANAHITHA</span>
              </span>
              <span className="hidden xl:block text-[10px] tracking-widest uppercase font-semibold text-text-secondary -mt-1">
                Clinical Healthcare Companion
              </span>
              <span className="hidden lg:block xl:hidden text-[9px] tracking-wider uppercase font-semibold text-text-secondary -mt-0.5">
                AI Companion
              </span>
            </div>
          </Link>

          {/* ===============================================================
              B & C. CENTRAL MULTI-PAGE ROUTE NAVIGATION (DESKTOP)
              =============================================================== */}
          <nav
            className="hidden lg:flex items-center bg-secondary-bg/80 border border-lavender/70 rounded-full px-1.5 py-1 shadow-2xs relative"
            aria-label="Main Navigation"
            onMouseLeave={scheduleClose}
          >
            {NAV_SECTIONS.map((item) => {
              const isActive =
                item.href === '/'
                  ? location.pathname === '/'
                  : location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
              const isDropdownOpen = activeDropdown === item.id

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => handleLinkMouseEnter(item.id)}
                >
                  <Link
                    to={item.href}
                    onClick={handleLinkClick}
                    onFocus={() => handleLinkMouseEnter(item.id)}
                    className={`typo-nav group relative flex items-center px-2.5 py-1.5 xl:px-3.5 xl:py-1.5 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-primary-violet focus-visible:outline-offset-2 select-none cursor-pointer ${
                      isActive
                        ? 'text-deep-plum font-bold'
                        : isDropdownOpen
                        ? 'text-deep-plum bg-white/90'
                        : 'text-text-secondary hover:text-deep-plum hover:bg-white/60'
                    }`}
                    aria-expanded={isDropdownOpen}
                    aria-haspopup="true"
                    aria-controls={`dropdown-panel-${item.id}`}
                  >
                    {/* Active Route Background Spring Pill */}
                    {isActive && (
                      <motion.span
                        layoutId={shouldReduceMotion ? undefined : 'activeNavFloatingPill'}
                        className="absolute inset-0 bg-white rounded-full shadow-xs border border-lavender/60 -z-10"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}

                    {/* Word Label */}
                    <span className="relative z-10 inline-flex items-center space-x-1">
                      <span className="inline-block transition-transform duration-200 group-hover:-translate-y-[0.5px] motion-reduce:transform-none">
                        {item.name}
                      </span>
                    </span>

                    {/* Animated Underline Indicator on Hover */}
                    {!isActive && (
                      <span
                        className={`absolute bottom-0.5 left-2.5 right-2.5 h-[1.5px] rounded-full bg-primary-violet origin-center transition-transform duration-250 ease-out motion-reduce:transition-none pointer-events-none ${
                          isDropdownOpen ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </Link>

                  {/* C. Interactive Dropdown Preview Panel */}
                  <AnimatePresence>
                    {isDropdownOpen && (
                      <motion.div
                        id={`dropdown-panel-${item.id}`}
                        role="region"
                        aria-label={`${item.name} section details`}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 8, scale: 0.98 }
                        }
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, y: 0, scale: 1 }
                        }
                        exit={
                          shouldReduceMotion ||
                          (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test')
                            ? undefined
                            : { opacity: 0, y: 6, scale: 0.98 }
                        }
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-80 sm:w-84 bg-white border border-lavender rounded-3xl p-5 shadow-lg shadow-deep-plum/5 z-50 overflow-hidden text-left"
                        onMouseEnter={handleDropdownMouseEnter}
                        onMouseLeave={scheduleClose}
                      >
                        {/* Dropdown Header: Section tag & Category */}
                        <div className="flex items-center justify-between pb-3 border-b border-lavender/50">
                          <div className="flex items-center space-x-2">
                            <div
                              className={`w-8 h-8 rounded-xl ${item.accent} flex items-center justify-center shadow-2xs border`}
                            >
                              <item.icon className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold tracking-widest uppercase text-text-secondary">
                              {item.tag}
                            </span>
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-text-secondary bg-secondary-bg px-2 py-0.5 rounded-full border border-lavender/60">
                            Page Route
                          </span>
                        </div>

                        {/* Dropdown Body: Title & Concise Descriptive Text */}
                        <div className="pt-3 pb-4 space-y-1.5">
                          <h4 className="typo-card-heading text-sm sm:text-base font-bold text-deep-plum leading-snug">
                            {item.heading}
                          </h4>
                          <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed font-normal">
                            {item.description}
                          </p>
                        </div>

                        {/* Dropdown Action: Direct router page navigation */}
                        <Link
                          to={item.href}
                          onClick={handleLinkClick}
                          className="btn-interactive typo-button w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-secondary-bg hover:bg-lavender text-deep-plum text-xs font-semibold border border-lavender/60 transition-all duration-200 group"
                        >
                          <span>{item.exploreLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-primary-violet transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </nav>

          {/* ===============================================================
              ACTION AREA: CHAT & EMERGENCY (RIGHT)
              =============================================================== */}
          <div className="hidden lg:flex items-center space-x-2 xl:space-x-2.5 shrink-0">
            {user ? (
              <Link
                to="/dashboard"
                onClick={handleLinkClick}
                className="text-xs font-semibold px-2.5 py-2 xl:px-3 rounded-full text-deep-plum hover:bg-secondary-bg transition-colors duration-200 flex items-center space-x-1 focus-visible:outline-2 focus-visible:outline-primary-violet"
              >
                <User className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={handleLinkClick}
                className="text-xs font-semibold px-2.5 py-2 xl:px-3 rounded-full text-deep-plum hover:bg-secondary-bg transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary-violet"
              >
                Log In
              </Link>
            )}

            {/* Primary Chat CTA - Visually Distinct SaaS Button */}
            <Link
              to="/chat"
              onClick={handleLinkClick}
              className="btn-interactive typo-button text-xs font-semibold px-3.5 py-2 xl:px-4.5 xl:py-2.5 rounded-full bg-primary-violet text-white hover:bg-primary-violet/90 shadow-xs focus-visible:outline-2 focus-visible:outline-primary-violet transition-all duration-200"
            >
              <span className="hidden xl:inline">Start Health Chat</span>
              <span className="xl:hidden">Start Chat</span>
            </Link>

            {/* Emergency Button */}
            <button
              onClick={() => {
                setActiveDropdown(null)
                onOpenEmergency?.()
              }}
              className="btn-interactive typo-button flex items-center space-x-1.5 xl:space-x-2 bg-emergency-red text-white text-xs font-bold px-3 py-2 xl:px-4 xl:py-2.5 rounded-full shadow-sm hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-emergency-red focus-visible:outline-offset-2 shrink-0 cursor-pointer"
              aria-label="Open emergency help"
            >
              <Phone className="w-3.5 h-3.5 fill-current animate-pulse shrink-0" />
              <span>Emergency</span>
            </button>
          </div>

          {/* ===============================================================
              D. TABLET & MOBILE COMPACT BAR & HAMBURGER
              =============================================================== */}
          <div className="flex items-center space-x-2 lg:hidden">
            <Link
              to="/chat"
              className="hidden sm:inline-flex btn-interactive typo-button text-xs font-semibold px-3 py-1.5 rounded-full bg-primary-violet text-white hover:bg-primary-violet/90 transition-colors shadow-2xs"
            >
              <span>Chat</span>
            </Link>

            <button
              onClick={() => onOpenEmergency?.()}
              className="bg-emergency-red text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-sm min-h-[38px] cursor-pointer"
              aria-label="Emergency help modal"
            >
              <Phone className="w-3 h-3 fill-current shrink-0" />
              <span>Emergency</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 sm:p-2.5 rounded-xl text-deep-plum hover:bg-secondary-bg focus-visible:outline-2 focus-visible:outline-primary-violet min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-colors"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ===============================================================
          D. MOBILE & TABLET ACCORDION DRAWER
          =============================================================== */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={
              shouldReduceMotion ||
              (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test')
                ? undefined
                : { opacity: 0, height: 0, transition: { duration: 0.18, ease: 'easeInOut' } }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full left-0 right-0 lg:hidden overflow-hidden bg-white border-b border-lavender px-4 pt-3 pb-6 space-y-3 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto"
          >
            {/* Expandable Accordion Rows for Navigation Sections */}
            <div className="space-y-2" aria-label="Mobile Navigation Accordion">
              {NAV_SECTIONS.map((item) => {
                const isActive =
                  item.href === '/'
                    ? location.pathname === '/'
                    : location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
                const isExpanded = expandedAccordion === item.id

                return (
                  <div
                    key={item.id}
                    className="border border-lavender/60 rounded-2xl bg-secondary-bg/50 overflow-hidden transition-colors"
                  >
                    {/* Accordion Row Header */}
                    <button
                      type="button"
                      onClick={() => toggleAccordion(item.id)}
                      className="w-full flex items-center justify-between p-3.5 text-left text-sm font-semibold text-deep-plum cursor-pointer min-h-[44px] focus-visible:outline-2 focus-visible:outline-primary-violet"
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-accordion-${item.id}`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg ${item.accent} flex items-center justify-center text-deep-plum border shadow-2xs shrink-0`}
                        >
                          <item.icon className="w-3.5 h-3.5" />
                        </div>
                        <span className={isActive ? 'font-bold text-deep-plum' : 'text-text-main'}>
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {isActive && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-deep-plum px-2 py-0.5 rounded-full bg-white border border-lavender">
                            Active
                          </span>
                        )}
                        <ChevronDown
                          className={`w-4 h-4 text-text-secondary transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {/* Accordion Row Body */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          id={`mobile-accordion-${item.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeInOut' }}
                          className="px-3.5 pb-3.5 pt-1 space-y-2 border-t border-lavender/40 bg-white"
                        >
                          <div className="typo-badge text-xs font-semibold uppercase tracking-wider text-deep-plum">
                            {item.heading}
                          </div>
                          <p className="typo-body-secondary text-xs sm:text-sm text-text-secondary leading-relaxed font-normal">
                            {item.description}
                          </p>
                          <Link
                            to={item.href}
                            onClick={handleLinkClick}
                            className="btn-interactive typo-button inline-flex items-center space-x-2 text-xs font-semibold text-deep-plum bg-secondary-bg hover:bg-lavender px-3.5 py-2.5 rounded-xl border border-lavender/60 shadow-2xs mt-1 w-full justify-between min-h-[44px]"
                          >
                            <span>{item.exploreLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-primary-violet shrink-0" />
                          </Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>

            {/* Mobile Actions: Auth & Primary Chat CTA */}
            <div className="pt-3 border-t border-lavender/60 flex flex-col space-y-2.5">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={handleLinkClick}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-deep-plum hover:bg-secondary-bg transition-colors btn-interactive min-h-[44px] flex items-center"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/history"
                    onClick={handleLinkClick}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-deep-plum hover:bg-secondary-bg transition-colors btn-interactive min-h-[44px] flex items-center"
                  >
                    Conversation History
                  </Link>
                  <Link
                    to="/profile"
                    onClick={handleLinkClick}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-deep-plum hover:bg-secondary-bg transition-colors btn-interactive min-h-[44px] flex items-center"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={handleLinkClick}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-deep-plum hover:bg-secondary-bg transition-colors btn-interactive min-h-[44px] flex items-center"
                  >
                    Settings
                  </Link>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pb-1">
                  <Link
                    to="/login"
                    onClick={handleLinkClick}
                    className="text-center py-2.5 rounded-xl border border-lavender text-deep-plum text-xs font-semibold hover:bg-secondary-bg transition-colors btn-interactive min-h-[44px] flex items-center justify-center"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={handleLinkClick}
                    className="text-center py-2.5 rounded-xl bg-deep-plum text-white text-xs font-semibold hover:bg-deep-plum/90 transition-colors btn-interactive min-h-[44px] flex items-center justify-center shadow-xs"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              <Link
                to="/chat"
                onClick={handleLinkClick}
                className="btn-interactive typo-button w-full text-center py-3 rounded-xl bg-primary-violet text-white text-sm font-semibold hover:bg-primary-violet/90 shadow-sm transition-colors flex items-center justify-center space-x-2 min-h-[48px]"
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span>Start Health Conversation</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
