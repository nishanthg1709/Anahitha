import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import LandingPage from './LandingPage'

// Mock EnvironmentCanvas to avoid heavy WebGL in JSDOM
vi.mock('../components/environment/EnvironmentCanvas', () => ({
  default: () => <div data-testid="mock-environment-canvas">3D Sanctuary Solarium Mock</div>,
}))

describe('LandingPage & Phase 7 UI Overlay', () => {
  beforeEach(() => {
    // Mock matchMedia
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

    // Mock IntersectionObserver
    window.IntersectionObserver = class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const renderLandingPage = () =>
    render(
      <AuthProvider>
        <BrowserRouter>
          <LandingPage />
        </BrowserRouter>
      </AuthProvider>
    )

  it('renders all core Phase 7 sections and anchors', () => {
    const { container } = renderLandingPage()

    // Anchors
    expect(container.querySelector('#sanctuary')).toBeTruthy()
    expect(container.querySelector('#about')).toBeTruthy()
    expect(container.querySelector('#capabilities')).toBeTruthy()
    expect(container.querySelector('#how-it-works')).toBeTruthy()
    expect(container.querySelector('#emergency-chat')).toBeTruthy()
    expect(container.querySelector('#safety')).toBeTruthy()
    expect(container.querySelector('#faq')).toBeTruthy()

    // Core branding and headers
    expect(screen.getAllByText('ANAHITHA').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Your Clinical Sanctuary for Conversational Healthcare/i)).toBeTruthy()
    expect(screen.getByText(/A Compassionate Sanctuary for Health Discovery/i)).toBeTruthy()
    expect(screen.getByText(/How Dr. Anahitha Can Assist You/i)).toBeTruthy()
    expect(screen.getByText(/How ANAHITHA Works/i)).toBeTruthy()
    expect(screen.getByText(/Clear Answers on Care & Capabilities/i)).toBeTruthy()
  })

  it('renders desktop navigation links with correct anchor targets', () => {
    const { container } = renderLandingPage()
    const nav = container.querySelector('nav[aria-label="Main Navigation"]')
    expect(nav).toBeTruthy()

    const links = nav.querySelectorAll('a')
    const hrefs = Array.from(links).map((l) => l.getAttribute('href'))
    expect(hrefs).toContain('#sanctuary')
    expect(hrefs).toContain('#about')
    expect(hrefs).toContain('#capabilities')
    expect(hrefs).toContain('#how-it-works')
    expect(hrefs).toContain('#safety')
    expect(hrefs).toContain('#faq')
  })

  it('toggles mobile menu drawer and closes on Escape key', async () => {
    const { container } = renderLandingPage()
    const toggleBtn = container.querySelector('button[aria-label="Open navigation menu"]')
    expect(toggleBtn).toBeTruthy()
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')

    // Open mobile menu
    await act(async () => {
      fireEvent.click(toggleBtn)
    })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
    expect(container.querySelector('#mobile-nav-drawer')).toBeTruthy()

    // Press Escape to close
    await act(async () => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
  })

  it('toggles FAQ accordion items and maintains accessibility attributes', async () => {
    renderLandingPage()

    const firstQuestion = screen.getByRole('button', {
      name: /Is Dr\. Anahitha a licensed medical doctor\?/i,
    })
    expect(firstQuestion).toBeTruthy()
    expect(firstQuestion.getAttribute('aria-expanded')).toBe('true') // default open

    const secondQuestion = screen.getByRole('button', {
      name: /Can ANAHITHA diagnose illnesses or prescribe medications\?/i,
    })
    expect(secondQuestion.getAttribute('aria-expanded')).toBe('false')

    // Click second question to open it
    await act(async () => {
      fireEvent.click(secondQuestion)
    })
    expect(secondQuestion.getAttribute('aria-expanded')).toBe('true')
  })

  it('opens and closes emergency modal from emergency action triggers', async () => {
    const { container } = renderLandingPage()

    // Find emergency button in header
    const emergencyBtn = container.querySelector('button[aria-label="Open emergency help"]')
    expect(emergencyBtn).toBeTruthy()

    await act(async () => {
      fireEvent.click(emergencyBtn)
    })

    // Emergency modal should be visible
    expect(screen.getByText(/Emergency Medical Notice/i)).toBeTruthy()
    expect(screen.getAllByText(/112/i).length).toBeGreaterThanOrEqual(1)

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /Close modal/i })
    await act(async () => {
      fireEvent.click(closeBtn)
    })
  })
})
