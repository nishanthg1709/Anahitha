import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import ManifestoSection, { MANIFESTO_PARAGRAPHS } from './ManifestoSection'

describe('ManifestoSection Component', () => {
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

  it('renders section container with id="manifesto", aria-label, and testid', () => {
    const { container } = render(<ManifestoSection />)
    const section = container.querySelector('#manifesto')

    expect(section).toBeDefined()
    expect(section?.getAttribute('aria-label')).toBe('Healthcare Manifesto')
    expect(section?.getAttribute('data-testid')).toBe('manifesto-section')
  })

  it('renders semantic h2 heading for the opening statement', () => {
    render(<ManifestoSection />)
    const heading = screen.getByRole('heading', { level: 2 })

    expect(heading).toBeDefined()
    expect(heading.textContent).toContain('Healthcare should never feel intimidating.')
  })

  it('contains all required manifesto statements across all paragraphs', () => {
    const { container } = render(<ManifestoSection />)
    const textContent = container.textContent || ''

    // Statement 1: Opening
    expect(textContent).toContain('Healthcare should never feel intimidating.')

    // Statement 2: Knowledge equity & empathy
    expect(textContent).toContain('Medical knowledge belongs to everyone.')
    expect(textContent).toContain('grounded in evidence, and delivered with empathy.')

    // Statement 3: Purpose & doctor preparation
    expect(textContent).toContain('ANAHITHA exists to bring clarity to health conversations')
    expect(textContent).toContain('prepare for more meaningful conversations with healthcare professionals.')

    // Statement 4: Replacement reassurance
    expect(textContent).toContain('Not a replacement for doctors.')
    expect(textContent).toContain('A companion for clearer conversations.')
  })

  it('renders all 58 words as individually tokenized animated words', () => {
    render(<ManifestoSection />)
    const words = screen.getAllByTestId('manifesto-word')

    // 5 + 18 + 25 + 10 = 58 total words
    expect(words.length).toBe(58)
  })

  it('renders core ethical reassurance chips', () => {
    render(<ManifestoSection />)

    expect(screen.getByText('Evidence-Grounded Literacy')).toBeDefined()
    expect(screen.getByText('Non-Diagnostic Clinical Boundary')).toBeDefined()
    expect(screen.getByText('Active Pre-AI 112 Safety Triage')).toBeDefined()
  })

  it('respects prefers-reduced-motion by rendering static text-white spans', () => {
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

    render(<ManifestoSection />)
    const words = screen.getAllByTestId('manifesto-word')

    expect(words.length).toBe(58)
    // In reduced motion, words have static text-white class
    expect(words[0].className).toContain('text-white')
  })
})
