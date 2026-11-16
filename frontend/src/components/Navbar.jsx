import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Phone, Menu, X, HeartHandshake, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function Navbar({ onOpenEmergency }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { user } = useAuth()
  const shouldReduceMotion = useReducedMotion()

  const navLinks = [
    { name: 'Features', href: '#features' },
    { name: '24/7 Emergency Chat', href: '#emergency-chat' },
    { name: 'Safety & Trust', href: '#safety' },
    { name: 'First-Aid Guides', href: '/emergency' },
  ]

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8FD]/90 backdrop-blur-md border-b border-lavender/40 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-3 group transition-transform duration-200 hover:opacity-95">
            <div className="w-10 h-10 rounded-2xl bg-plum flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200">
              <HeartHandshake className="w-6 h-6 text-rose" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-tight text-plum">
                ANAHITHA
              </span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-plum/60 -mt-1">
                Healthcare AI
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-sm font-medium text-plum/80 hover:text-plum transition-colors duration-200 relative py-1 hover:underline underline-offset-4 decoration-rose decoration-2"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Action Area: Start Chat, Auth, & Emergency Button */}
          <div className="hidden sm:flex items-center space-x-3">
            {user ? (
              <Link
                to="/dashboard"
                className="text-xs font-semibold px-3 py-2 rounded-full text-plum hover:bg-lavender-light transition-colors duration-200 flex items-center space-x-1"
              >
                <User className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="text-xs font-semibold px-3 py-2 rounded-full text-plum hover:bg-lavender-light transition-colors duration-200"
              >
                Log In
              </Link>
            )}

            <Link
              to="/chat"
              className="btn-interactive text-xs font-semibold px-4 py-2.5 rounded-full border border-plum/20 text-plum hover:bg-lavender-light hover:border-lavender"
            >
              Start Conversation
            </Link>

            {/* Clearly visible Red Emergency Button */}
            <button
              onClick={onOpenEmergency}
              className="btn-interactive flex items-center space-x-2 bg-emergency-red text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-lg shadow-emergency-red/25 hover:bg-red-700 hover:shadow-red-600/35"
              aria-label="Open emergency help"
            >
              <Phone className="w-3.5 h-3.5 fill-current animate-pulse" />
              <span>Emergency</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              onClick={onOpenEmergency}
              className="bg-emergency-red text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center space-x-1 shadow"
            >
              <Phone className="w-3 h-3 fill-current" />
              <span>Emergency</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-plum hover:bg-lavender-light focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer with Smooth Animation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: 'easeInOut' }}
            className="md:hidden overflow-hidden bg-white/95 border-b border-lavender px-4 pt-3 pb-6 space-y-3 shadow-xl"
          >
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-plum hover:bg-lavender-light transition-colors"
              >
                {link.name}
              </a>
            ))}
            <div className="pt-2 border-t border-lavender/50 flex flex-col space-y-2">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/history"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors"
                  >
                    Conversation History
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-semibold text-plum hover:bg-lavender-light transition-colors"
                  >
                    Settings
                  </Link>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pb-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 rounded-xl border border-lavender text-plum text-xs font-semibold hover:bg-lavender-light transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2 rounded-xl bg-plum text-white text-xs font-semibold hover:bg-plum/90 transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
              <Link
                to="/chat"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl bg-plum text-white text-sm font-semibold hover:bg-plum/90 shadow-sm transition-colors"
              >
                Start Conversation
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

