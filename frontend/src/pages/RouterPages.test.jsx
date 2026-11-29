import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import AboutPage from './AboutPage'
import FeaturesPage from './FeaturesPage'
import HowItWorksPage from './HowItWorksPage'
import SafetyPage from './SafetyPage'
import NotFoundPage from './NotFoundPage'

describe('Multi-Page Website Routing & Dedicated Pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    window.IntersectionObserver = class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
  })

  it('renders dedicated AboutPage at /about', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/about']}>
          <AboutPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByText(/A Compassionate Companion for Health Discovery/i)).toBeDefined()
    expect(screen.getByText(/Clinical Identity & Educational Mission/i)).toBeDefined()
    expect(screen.getAllByText(/Human-Centered Digital Design/i).length).toBeGreaterThanOrEqual(1)
  })

  it('renders dedicated FeaturesPage at /features', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/features']}>
          <FeaturesPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByText(/Clinical Healthcare Assistance Tools/i)).toBeDefined()
    expect(screen.getByText(/Core Capabilities & Healthcare Tools/i)).toBeDefined()
    expect(screen.getAllByText(/AI Health Conversations/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Built on Evidence, Grounded in Humility/i)).toBeDefined()
  })

  it('renders dedicated HowItWorksPage at /how-it-works', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/how-it-works']}>
          <HowItWorksPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getAllByText(/How ANAHITHA Works/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Transparent Clinical Pipeline/i)).toBeDefined()
    expect(screen.getAllByText(/Pre-AI Rule Triage/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Evidence Retrieval/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Doctor Visit Preparation & Briefing/i).length).toBeGreaterThanOrEqual(1)
  })

  it('renders dedicated SafetyPage at /safety', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/safety']}>
          <SafetyPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByText(/Safety, Ethics & Clinical Guardrails/i)).toBeDefined()
    expect(screen.getByText(/Clinical Boundaries & Ethical Guardrails/i)).toBeDefined()
    expect(screen.getAllByText(/Not a Licensed Doctor/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Never Diagnoses or Prescribes/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Real-time Emergency Screening/i).length).toBeGreaterThanOrEqual(1)
  })

  it('renders dedicated NotFoundPage at unknown route', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/unknown-route-404']}>
          <NotFoundPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByText(/Sanctuary Page Not Found/i)).toBeDefined()
    expect(screen.getByText(/Error 404 • Page Not Found/i)).toBeDefined()
    expect(screen.getByRole('link', { name: /Return to Home/i })).toBeDefined()
    expect(screen.getAllByRole('link', { name: /Start Health Chat/i }).length).toBeGreaterThanOrEqual(1)
  })
})
