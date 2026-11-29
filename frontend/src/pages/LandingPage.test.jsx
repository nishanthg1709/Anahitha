import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import LandingPage from './LandingPage'

describe('LandingPage Minimal Single Viewport Layout', () => {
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

  it('renders the minimal landing layout with headline, supporting sentence, CTA, and Dr. Anahitha image', () => {
    const { container } = renderLandingPage()

    // Navbar, Hero (#sanctuary), and 2D background are present
    expect(container.querySelector('nav[aria-label="Main Navigation"]')).toBeTruthy()
    expect(container.querySelector('#sanctuary')).toBeTruthy()
    expect(container.querySelector('[data-testid="landing-ambient-stage"]')).toBeTruthy()
    expect(container.querySelector('[data-testid="character-stage"]')).toBeTruthy()
    expect(container.querySelector('footer')).toBeTruthy()

    // Verified: vertically stacked promotional sections are absent
    expect(container.querySelector('#manifesto')).toBeNull()
    expect(container.querySelector('#about')).toBeNull()
    expect(container.querySelector('#capabilities')).toBeNull()
    expect(container.querySelector('#how-it-works')).toBeNull()
    expect(container.querySelector('#safety')).toBeNull()
    expect(container.querySelector('#faq')).toBeNull()

    // Core branding and minimal hero headline
    expect(screen.getAllByText('ANAHITHA').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Your Health, With a Little More Care.')).toBeTruthy()
    expect(screen.getByText('Meet Dr. Anahitha, your AI healthcare companion.')).toBeTruthy()

    // Prominent CTA
    const chatCtas = screen.getAllByRole('link', { name: /Start Health Chat/i })
    expect(chatCtas.length).toBeGreaterThanOrEqual(1)
    expect(chatCtas.some((el) => el.getAttribute('href') === '/chat')).toBe(true)

    // Approved character image
    const characterImg = screen.getByAltText(/Dr. Anahitha - Virtual AI Healthcare Companion/i)
    expect(characterImg).toBeTruthy()
    expect(characterImg.getAttribute('src')).toBe('/dr-anahitha.png')
  })

  it('renders desktop navigation links with correct multi-page route targets', () => {
    const { container } = renderLandingPage()
    const nav = container.querySelector('nav[aria-label="Main Navigation"]')
    expect(nav).toBeTruthy()

    const links = nav.querySelectorAll('a')
    const hrefs = Array.from(links).map((l) => l.getAttribute('href'))
    expect(hrefs).toContain('/')
    expect(hrefs).toContain('/about')
    expect(hrefs).toContain('/features')
    expect(hrefs).toContain('/how-it-works')
    expect(hrefs).toContain('/safety')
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

  it('verifies chat composer, textarea, and suggested prompts are absent from the landing page', () => {
    const { container } = renderLandingPage()

    // Verify textarea and chat composer are absent
    expect(container.querySelector('textarea')).toBeNull()
    expect(screen.queryByLabelText(/Ask Dr. Anahitha a health question/i)).toBeNull()
    expect(screen.queryByPlaceholderText(/Ask Dr. Anahitha about symptoms, wellness, or care.../i)).toBeNull()

    // Verify suggested health prompt pills are absent
    expect(screen.queryByText(/I have a headache\. What should I know\?/i)).toBeNull()
    expect(screen.queryByText(/Help me understand my symptoms\./i)).toBeNull()
    expect(screen.queryByText(/How can I improve my sleep\?/i)).toBeNull()
    expect(screen.queryByText(/What should I discuss with my doctor\?/i)).toBeNull()

    // Verify promotional floating cards are absent
    expect(container.querySelector('[data-testid="floating-card"]')).toBeNull()
    expect(screen.queryByText('SAFETY SCREENING')).toBeNull()
    expect(screen.queryByText('MEDICAL KNOWLEDGE')).toBeNull()
    expect(screen.queryByText('VISIT PREPARATION')).toBeNull()
  })
})
