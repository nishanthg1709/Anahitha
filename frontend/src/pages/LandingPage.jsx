import { useState } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Footer from '../components/Footer'
import EmergencyModal from '../components/EmergencyModal'

export default function LandingPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  return (
    <div className="min-h-screen flex flex-col justify-between bg-soft-lavender text-deep-plum font-sans selection:bg-pale-lilac selection:text-deep-plum overflow-x-clip relative">
      {/* 2D Ambient Lavender Background Layer */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
        data-testid="landing-ambient-stage"
      >
        <div className="absolute -top-[15%] -left-[10%] w-[55vw] h-[55vw] rounded-full bg-pale-lilac/35 blur-3xl" />
        <div className="absolute top-[35%] -right-[15%] w-[45vw] h-[45vw] rounded-full bg-lavender-accent/20 blur-3xl" />
        <div className="absolute bottom-[5%] left-[20%] w-[40vw] h-[40vw] rounded-full bg-soft-lavender/40 blur-3xl" />
      </div>

      {/* Shared Navigation */}
      <Navbar onOpenEmergency={handleOpenEmergency} />

      {/* Main Content: Single Viewport-Focused 2D Hero & Direct Chat Layout */}
      <main className="flex-grow flex items-center justify-center relative z-10 w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <Hero />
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
