import { HeartHandshake, Phone, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useScrollReveal } from '../hooks/useScrollReveal'

export default function Footer({ onOpenEmergency }) {
  const footerRef = useScrollReveal({ threshold: 0.05 })

  return (
    <footer
      ref={footerRef}
      className="bg-plum text-white border-t border-plum/80 pt-16 pb-12 overflow-hidden"
    >
      <div className="reveal-group max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Info */}
          <div className="reveal-item md:col-span-5 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center">
                <HeartHandshake className="w-6 h-6 text-rose" />
              </div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white">
                ANAHITHA
              </span>
            </div>
            <p className="text-sm text-lavender-light/80 leading-relaxed max-w-sm font-normal">
              Your Clinical AI Healthcare Companion. Explore trusted health topics, prepare for doctor appointments, and experience compassionate conversational healthcare in the Sanctuary Solarium.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="reveal-item stagger-1 md:col-span-3 space-y-3">
            <h4 className="text-xs uppercase font-bold tracking-widest text-rose">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm text-lavender-light/80 font-medium">
              <li>
                <a href="#sanctuary" className="hover:text-white transition-colors duration-200">
                  Sanctuary Solarium
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors duration-200">
                  About ANAHITHA
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-white transition-colors duration-200">
                  Capabilities &amp; Modes
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors duration-200">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#safety" className="hover:text-white transition-colors duration-200">
                  Safety &amp; Clinical Boundaries
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white transition-colors duration-200">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <Link to="/chat" className="hover:text-white transition-colors duration-200">
                  Start Companion Conversation
                </Link>
              </li>
            </ul>
          </div>

          {/* Emergency Notice & Quick First-Aid Links */}
          <div className="reveal-item stagger-2 md:col-span-4 space-y-3">
            <h4 className="text-xs uppercase font-bold tracking-widest text-emergency-red">
              Emergency Protocol
            </h4>
            <p className="text-xs text-lavender-light/70 leading-relaxed">
              In an urgent medical emergency, call <strong>112</strong> (India) or your local emergency number immediately. ANAHITHA cannot dispatch emergency personnel.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenEmergency}
                className="btn-interactive inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emergency-red text-white text-xs font-bold shadow hover:bg-red-700"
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

        {/* Disclaimer Block */}
        <div className="reveal-item stagger-3 pt-8 pb-4 text-center space-y-3">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-lavender-light/80 max-w-4xl mx-auto leading-relaxed">
            <strong className="text-white block mb-1">Medical Disclaimer &amp; Boundaries:</strong>
            ANAHITHA and Dr. Anahitha are AI educational wellness tools for informational
            purposes only. They do not formulate clinical diagnoses, prescribe medication,
            or replace consultation with a licensed doctor, therapist, or hospital. Always seek the advice
            of qualified healthcare providers with any medical questions.
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-lavender-light/60 pt-4">
            <p>&copy; {new Date().getFullYear()} ANAHITHA Healthcare AI. All rights reserved.</p>
            <div className="flex items-center space-x-1 mt-2 sm:mt-0">
              <span>Dedicated to supportive healthcare communication</span>
              <Heart className="w-3 h-3 text-rose fill-current" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
