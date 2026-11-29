import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Hero from './Hero'

describe('Hero Minimal Healthcare Redesign Component', () => {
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
  })

  const renderHero = () =>
    render(
      <BrowserRouter>
        <Hero />
      </BrowserRouter>
    )

  it('renders the short headline "Your Health, With a Little More Care."', () => {
    renderHero()
    expect(screen.getByText('Your Health, With a Little More Care.')).toBeDefined()
  })

  it('renders the short supporting sentence "Meet Dr. Anahitha, your AI healthcare companion."', () => {
    renderHero()
    expect(screen.getByText('Meet Dr. Anahitha, your AI healthcare companion.')).toBeDefined()
  })

  it('renders the prominent "Start Health Chat" CTA button linking to /chat', () => {
    renderHero()
    const chatCta = screen.getByRole('link', { name: /Start Health Chat/i })
    expect(chatCta).toBeDefined()
    expect(chatCta.getAttribute('href')).toBe('/chat')
  })

  it('renders the approved Dr. Anahitha image asset at /dr-anahitha.png', () => {
    renderHero()
    const characterImg = screen.getByAltText(/Dr. Anahitha - Virtual AI Healthcare Companion/i)
    expect(characterImg).toBeDefined()
    expect(characterImg.getAttribute('src')).toBe('/dr-anahitha.png')
  })

  it('renders the character stage with correct testid', () => {
    const { container } = renderHero()
    const stage = container.querySelector('[data-testid="character-stage"]')
    expect(stage).toBeDefined()
  })

  it('verifies chat composer, textarea, and suggested prompts are completely removed', () => {
    const { container } = renderHero()
    // No textarea or composer
    expect(container.querySelector('textarea')).toBeNull()
    expect(screen.queryByLabelText(/Ask Dr. Anahitha a health question/i)).toBeNull()
    expect(screen.queryByPlaceholderText(/Ask Dr. Anahitha about symptoms, wellness, or care.../i)).toBeNull()

    // No suggested prompt buttons
    expect(screen.queryByText(/I have a headache\. What should I know\?/i)).toBeNull()
    expect(screen.queryByText(/Help me understand my symptoms\./i)).toBeNull()
    expect(screen.queryByText(/How can I improve my sleep\?/i)).toBeNull()
    expect(screen.queryByText(/What should I discuss with my doctor\?/i)).toBeNull()
  })

  it('verifies promotional floating cards and extra paragraphs are removed', () => {
    const { container } = renderHero()
    expect(container.querySelector('[data-testid="floating-card"]')).toBeNull()
    expect(screen.queryByText('SAFETY SCREENING')).toBeNull()
    expect(screen.queryByText('MEDICAL KNOWLEDGE')).toBeNull()
    expect(screen.queryByText('VISIT PREPARATION')).toBeNull()
    expect(screen.queryByText(/CARE, REIMAGINED\./i)).toBeNull()
  })

  it('handles prefers-reduced-motion without throwing errors', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    renderHero()
    expect(screen.getByText('Your Health, With a Little More Care.')).toBeDefined()
  })
})
