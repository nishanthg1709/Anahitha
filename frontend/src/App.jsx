import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import ProtectedRoute from './components/ProtectedRoute'
import FloatingEmergencyButton from './components/FloatingEmergencyButton'

const AboutPage = lazy(() => import('./pages/AboutPage'))
const FeaturesPage = lazy(() => import('./pages/FeaturesPage'))
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'))
const SafetyPage = lazy(() => import('./pages/SafetyPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const EmergencyPage = lazy(() => import('./pages/EmergencyPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-primary-bg flex items-center justify-center p-6">
      <div className="flex flex-col items-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-lavender border-t-primary-violet animate-spin" />
        <span className="text-xs font-semibold text-text-secondary">Loading ANAHITHA...</span>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Reset scroll on route change */}
        <ScrollToTop />

        {/* Floating emergency button visible on non-chat/non-emergency pages */}
        <FloatingEmergencyButton />

        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Multi-page Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/safety" element={<SafetyPage />} />

            {/* AI Chat & Emergency Guidance */}
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/emergency-chat" element={<ChatPage initialEmergencyMode={true} />} />
            <Route path="/emergency" element={<EmergencyPage />} />

            {/* Authentication & Privacy */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />

            {/* Protected Patient Account Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <HistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* 404 Catch-All Page */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
