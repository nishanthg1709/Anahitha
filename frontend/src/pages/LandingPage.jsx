import { useState } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Features from '../components/Features'
import EmergencySection from '../components/EmergencySection'
import SafetyTrust from '../components/SafetyTrust'
import Footer from '../components/Footer'
import EmergencyModal from '../components/EmergencyModal'

export default function LandingPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8FD] text-plum font-sans selection:bg-lavender selection:text-plum">
      {/* Navigation */}
      <Navbar onOpenEmergency={handleOpenEmergency} />

      {/* Main Content Sections */}
      <main className="flex-grow">
        {/* 1) Hero Section */}
        <Hero />

        {/* 2) Six Feature Cards */}
        <Features />

        {/* 3) Prominent 24/7 Emergency Chat & 112 Section */}
        <EmergencySection onOpenModal={handleOpenEmergency} />

        {/* 4) Safety and Trust Section */}
        <SafetyTrust />
      </main>

      {/* Footer */}
      <Footer onOpenEmergency={handleOpenEmergency} />

      {/* Modal triggered by any Emergency CTA */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergency}
      />
    </div>
  )
}

