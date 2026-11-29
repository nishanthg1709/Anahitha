import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, Sparkles, MessageCircle, ArrowRight } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import EmergencyModal from '../components/EmergencyModal'

export default function NotFoundPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  return (
    <div className="min-h-screen flex flex-col bg-primary-bg text-text-main font-sans selection:bg-lavender selection:text-deep-plum overflow-x-clip relative">
      {/* 2D Ambient Background Tint */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-[15%] -left-[10%] w-[55vw] h-[55vw] rounded-full bg-lavender/25 blur-3xl" />
        <div className="absolute top-[40%] -right-[15%] w-[45vw] h-[45vw] rounded-full bg-secondary-bg/50 blur-3xl" />
      </div>

      {/* Shared Navigation */}
      <Navbar onOpenEmergency={handleOpenEmergency} />

      <main className="flex-grow flex items-center justify-center py-20 px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-lg mx-auto text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-secondary-bg border border-lavender flex items-center justify-center mx-auto text-primary-violet shadow-sm">
            <Compass className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="typo-eyebrow text-xs font-bold text-primary-violet tracking-wider uppercase">
              Error 404 • Page Not Found
            </span>
            <h1 className="typo-hero-heading font-serif text-4xl sm:text-5xl font-bold text-deep-plum">
              Sanctuary Page Not Found
            </h1>
            <p className="typo-body text-sm sm:text-base text-text-secondary leading-relaxed">
              The healthcare resource or clinical page you are looking for does not exist, has been relocated, or is temporarily unavailable.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/"
              className="btn-interactive typo-button inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-full bg-deep-plum text-white font-semibold text-sm shadow-sm hover:bg-deep-plum/90 transition-all w-full sm:w-auto"
            >
              <Compass className="w-4 h-4 text-rose" />
              <span>Return to Home</span>
            </Link>
            <Link
              to="/chat"
              className="btn-interactive typo-button inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-full bg-primary-violet text-white font-semibold text-sm shadow-sm hover:bg-primary-violet/90 transition-all w-full sm:w-auto"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>Start Health Chat</span>
              <ArrowRight className="w-4 h-4 text-white/80" />
            </Link>
          </div>
        </div>
      </main>

      {/* Shared Footer */}
      <Footer onOpenEmergency={handleOpenEmergency} />

      {/* Emergency Modal */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergency}
      />
    </div>
  )
}
