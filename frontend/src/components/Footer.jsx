import { HeartHandshake, Phone, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { FadeUp } from './reveal/EditorialReveal'

export default function Footer({ onOpenEmergency }) {
  const footerRef = useScrollReveal({ threshold: 0.05 })

  return (
    <footer
      ref={footerRef}
      className="bg-deep-plum text-white border-t border-deep-plum/80 pt-16 pb-12 overflow-hidden"
    >
      <FadeUp duration={0.65} yOffset={16} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center">
                <HeartHandshake className="w-6 h-6 text-lavender-accent" />
              </div>
              <span className="font-sans text-2xl font-bold tracking-tight text-white">
                ANAHITHA
              </span>
            </div>
            <p className="typo-body-secondary text-sm text-pale-lilac/85 leading-relaxed max-w-sm font-normal">
              Your Clinical AI Healthcare Companion. Explore trusted health topics, prepare for doctor appointments, and experience compassionate conversational healthcare in a calming, accessible digital environment.
            </p>
          </div>

          {/* Navigation Links - Updated to Multi-Page Routes */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="typo-eyebrow text-xs uppercase font-bold tracking-wider text-lavender-accent">
              Navigation
            </h4>
            <ul className="space-y-2 typo-nav text-sm text-pale-lilac/80 font-medium">
              <li>
                <Link to="/" className="hover:text-white transition-colors duration-200">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors duration-200">
                  About ANAHITHA
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-white transition-colors duration-200">
                  Clinical AI Features
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white transition-colors duration-200">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/safety" className="hover:text-white transition-colors duration-200">
                  Safety &amp; Clinical Boundaries
                </Link>
              </li>
              <li>
                <Link to="/chat" className="hover:text-white transition-colors duration-200">
                  Start Health Chat
                </Link>
              </li>
            </ul>
          </div>

          {/* Emergency Notice & Quick First-Aid Links */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="typo-eyebrow text-xs uppercase font-bold tracking-wider text-emergency-red">
              Emergency Protocol
            </h4>
            <p className="typo-caption text-xs text-pale-lilac/75 leading-relaxed">
              In an urgent medical emergency, call <strong>112</strong> (India) or your local emergency number immediately. ANAHITHA cannot dispatch emergency personnel.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenEmergency}
                className="btn-interactive typo-button inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emergency-red text-white text-xs font-bold shadow hover:bg-red-700"
              >
                <Phone className="w-3.5 h-3.5 fill-current" />
                <span>Emergency Help (Dial 112)</span>
              </button>
              <Link
                to="/emergency"
                className="btn-interactive inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white font-medium transition-colors"
              >
                <span>First-Aid Guides</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Non-Diagnostic Clinical Boundaries Notice */}
        <div className="pt-8 pb-4 text-center space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-pale-lilac/70">
            <span>&copy; {new Date().getFullYear()} ANAHITHA Healthcare Companion.</span>
            <span>•</span>
            <Link to="/privacy" className="hover:text-white transition-colors duration-200">
              Privacy &amp; Data Safeguards
            </Link>
            <span>•</span>
            <Link to="/settings" className="hover:text-white transition-colors duration-200">
              Data Management &amp; Deletion
            </Link>
          </div>

          <div className="max-w-2xl mx-auto p-3.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-pale-lilac/60 leading-relaxed">
            <p className="flex items-start justify-center space-x-1.5 text-center">
              <Heart className="w-3.5 h-3.5 text-lavender-accent shrink-0 mt-0.5" />
              <span>
                <strong>Clinical Educational Notice:</strong> Dr. Anahitha is an artificial intelligence healthcare companion developed strictly for educational health literacy, preparation for physician appointments, and wellness discovery. She is not a licensed doctor, cannot evaluate diagnostic labs, and never prescribes pharmaceuticals.
              </span>
            </p>
          </div>
        </div>
      </FadeUp>
    </footer>
  )
}
