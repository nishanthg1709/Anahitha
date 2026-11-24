import { useState } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import AboutSection from '../components/AboutSection'
import Features from '../components/Features'
import HowItWorks from '../components/HowItWorks'
import EmergencySection from '../components/EmergencySection'
import SafetyTrust from '../components/SafetyTrust'
import FaqSection from '../components/FaqSection'
import Footer from '../components/Footer'
import EmergencyModal from '../components/EmergencyModal'

export default function LandingPage() {
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false)

  const handleOpenEmergency = () => setIsEmergencyModalOpen(true)
  const handleCloseEmergency = () => setIsEmergencyModalOpen(false)

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8FD] text-plum font-sans selection:bg-lavender selection:text-plum overflow-x-hidden">
      {/* 1) Premium Responsive Navigation with Scroll Spy */}
      <Navbar onOpenEmergency={handleOpenEmergency} />

      {/* Main Content Sections */}
      <main className="flex-grow">
        {/* 2) Hero Section with Interactive Sanctuary Solarium Overlay */}
        <Hero />

        {/* 3) About ANAHITHA & Solarium Biophilic Architecture */}
        <AboutSection />

        {/* 4) Healthcare Assistance Capabilities */}
        <Features />

        {/* 5) How ANAHITHA Works (3-Step Progressive Timeline) */}
        <HowItWorks />

        {/* 6) Prominent 24/7 Emergency Chat & 112 Direct Dial */}
        <EmergencySection onOpenModal={handleOpenEmergency} />

        {/* 7) Safety, Clinical Boundaries & Privacy Safeguards */}
        <SafetyTrust />

        {/* 8) Frequently Asked Questions (Accessible Accordion) */}
        <FaqSection />
      </main>

      {/* 9) Comprehensive Sitemap & Clinical Disclaimer Footer */}
      <Footer onOpenEmergency={handleOpenEmergency} />

      {/* Modal triggered by any Emergency CTA */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergency}
      />
    </div>
  )
}
