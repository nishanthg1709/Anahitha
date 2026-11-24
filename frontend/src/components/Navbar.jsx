import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Phone, Menu, X, HeartHandshake, User, Sparkles } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function Navbar({ onOpenEmergency }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('sanctuary')
  const { user } = useAuth()
  const shouldReduceMotion = useReducedMotion()

  const navLinks = [
    { name: 'Sanctuary', href: '#sanctuary' },
    { name: 'About', href: '#about' },
    { name: 'Capabilities', href: '#capabilities' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Safety', href: '#safety' },
    { name: 'FAQ', href: '#faq' },
  ]

  // Active section tracking (Scroll Spy)
  useEffect(() => {
    if (typeof window === 'undefined') return

    const sectionIds = ['sanctuary', 'about', 'capabilities', 'how-it-works', 'safety', 'faq']

    const handleScroll = () => {
      const scrollPos = window.scrollY + 140
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i]
        const element = document.getElementById(id)
        if (element) {
          const top = element.offsetTop
          if (scrollPos >= top) {
            setActiveSection(id)
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Keyboard Escape key handling for mobile drawer accessibility
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileMenuOpen])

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

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8FD]/85 backdrop-blur-md border-b border-lavender/40 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand Emblem */}
          <Link
            to="/"
            className="flex items-center space-x-3 group transition-transform duration-200 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-plum focus-visible:outline-offset-2 rounded-xl"
            aria-label="ANAHITHA Home"
          >
            <div className="w-10 h-10 rounded-2xl bg-plum flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200">
              <HeartHandshake className="w-5 h-5 text-rose" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-tight text-plum flex items-center space-x-1">
                <span>ANAHITHA</span>
              </span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-plum/60 -mt-1">
                Clinical Healthcare Companion
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links (with Scroll Spy Highlighting) */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2" aria-label="Main Navigation">
            {navLinks.map((link) => {
              const isActive = activeSection === link.href.replace('#', '')
              return (
                <a
                  key={link.name}
                  href={link.href}
                  className={`relative text-xs xl:text-sm font-semibold px-3.5 py-1.5 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-plum focus-visible:outline-offset-2 btn-interactive ${
                    isActive
                      ? 'text-plum'
                      : 'text-plum/70 hover:text-plum hover:bg-white/80'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={shouldReduceMotion ? undefined : 'activeNavSection'}
                      className="absolute inset-0 bg-lavender-light rounded-full shadow-xs -z-10"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{link.name}</span>
                </a>
              )
            })}
          </nav>

          {/* Action Area: Start Chat, Auth, & Emergency Button */}
          <div className="hidden sm:flex items-center space-x-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="text-xs font-semibold px-3 py-2 rounded-full text-plum hover:bg-lavender-light transition-colors duration-200 flex items-center space-x-1 focus-visible:outline-2 focus-visible:outline-plum"
              >
                <User className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="text-xs font-semibold px-3 py-2 rounded-full text-plum hover:bg-lavender-light transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-plum"
              >
                Log In
              </Link>
            )}

            <Link
              to="/chat"
              className="btn-interactive text-xs font-semibold px-4 py-2.5 rounded-full border border-plum/20 bg-white/70 text-plum hover:bg-lavender-light hover:border-lavender shadow-xs focus-visible:outline-2 focus-visible:outline-plum"
            >
              Start Health Chat
            </Link>

            {/* Clearly visible Red Emergency Button */}
            <button
              onClick={onOpenEmergency}
              className="btn-interactive flex items-center space-x-2 bg-emergency-red text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-md shadow-emergency-red/20 hover:bg-red-700 hover:shadow-red-600/30 focus-visible:outline-2 focus-visible:outline-emergency-red focus-visible:outline-offset-2"
              aria-label="Open emergency help"
            >
              <Phone className="w-3.5 h-3.5 fill-current animate-pulse" />
              <span>Emergency</span>
            </button>
          </div>

          {/* Mobile Menu & Emergency Header Actions */}
          <div className="flex items-center space-x-2 lg:hidden">
            <button
              onClick={onOpenEmergency}
              className="bg-emergency-red text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-sm min-h-[38px]"
              aria-label="Emergency help modal"
            >
              <Phone className="w-3 h-3 fill-current" />
              <span>Emergency</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 sm:p-2.5 rounded-xl text-plum hover:bg-lavender-light focus-visible:outline-2 focus-visible:outline-plum min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Accessible Mobile Drawer with Smooth Animation */}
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
              shouldReduceMotion || (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test')
                ? undefined
                : { opacity: 0, height: 0, transition: { duration: 0.18, ease: 'easeInOut' } }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden overflow-hidden bg-white/98 backdrop-blur-xl border-b border-lavender px-4 pt-3 pb-6 space-y-3 shadow-xl"
          >
            <nav className="space-y-1">
              {navLinks.map((link) => {
                const isActive = activeSection === link.href.replace('#', '')
                return (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors btn-interactive ${
                      isActive
                        ? 'bg-lavender-light text-plum'
                        : 'text-plum/80 hover:bg-lavender-light/50'
                    }`}
                  >
                    {link.name}
                  </a>
                )
              })}
            </nav>

            <div className="pt-3 border-t border-lavender/50 flex flex-col space-y-2.5">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors btn-interactive"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/history"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors btn-interactive"
                  >
                    Conversation History
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors btn-interactive"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors btn-interactive"
                  >
                    Settings
                  </Link>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pb-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 rounded-xl border border-lavender text-plum text-xs font-semibold hover:bg-lavender-light transition-colors btn-interactive"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 rounded-xl bg-plum text-white text-xs font-semibold hover:bg-plum/90 transition-colors btn-interactive"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              <Link
                to="/chat"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-interactive w-full text-center py-3 rounded-xl bg-plum text-white text-sm font-semibold hover:bg-plum/90 shadow-sm transition-colors flex items-center justify-center space-x-2"
              >
                <Sparkles className="w-4 h-4 text-rose" />
                <span>Start Health Conversation</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
