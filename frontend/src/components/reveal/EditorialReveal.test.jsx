import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  MaskedHeading,
  MaskedReveal,
  FadeUp,
  StaggerGroup,
  StaggerItem,
} from './EditorialReveal'

describe('EditorialReveal Components', () => {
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

  it('renders MaskedHeading with semantic tag and multiple lines', () => {
    render(
      <MaskedHeading
        as="h2"
        lines={['Clinical Complexity', 'Living Architecture']}
        className="test-heading"
      />
    )

    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading).toBeDefined()
    expect(heading.textContent).toContain('Clinical Complexity')
    expect(heading.textContent).toContain('Living Architecture')
    expect(heading.className).toContain('test-heading')

    const lineElements = screen.getAllByTestId('masked-heading-line')
    expect(lineElements.length).toBe(2)
  })

  it('renders MaskedReveal wrapping children in overflow-hidden mask', () => {
    const { container } = render(
      <MaskedReveal className="test-mask">
        <span>Eyebrow Pill</span>
      </MaskedReveal>
    )

    expect(screen.getByText('Eyebrow Pill')).toBeDefined()
    expect(container.firstChild?.className).toContain('overflow-hidden')
    expect(container.firstChild?.className).toContain('test-mask')
  })

  it('renders FadeUp with custom semantic tag and children without nesting div in p', () => {
    const { container } = render(
      <FadeUp as="p" className="test-fade">
        Supporting narrative text
      </FadeUp>
    )

    const p = screen.getByText('Supporting narrative text')
    expect(p).toBeDefined()
    // Inner tag should be a span (not div) when as="p" to prevent invalid HTML
    expect(container.querySelector('p > div')).toBeNull()
  })

  it('renders StaggerGroup and StaggerItem sequence', () => {
    render(
      <StaggerGroup className="grid">
        <StaggerItem>
          <div>Card 1</div>
        </StaggerItem>
        <StaggerItem>
          <div>Card 2</div>
        </StaggerItem>
      </StaggerGroup>
    )

    expect(screen.getByText('Card 1')).toBeDefined()
    expect(screen.getByText('Card 2')).toBeDefined()
  })

  it('bypasses animations when prefers-reduced-motion is active', () => {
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

    render(
      <MaskedHeading
        as="h3"
        lines={['Line A', 'Line B']}
      />
    )

    const heading = screen.getByRole('heading', { level: 3 })
    expect(heading).toBeDefined()
    // In reduced motion, lines render directly as block spans without masked-heading-line testid wrapper
    expect(screen.queryByTestId('masked-heading-line')).toBeNull()
    expect(heading.textContent).toContain('Line A')
    expect(heading.textContent).toContain('Line B')
  })
})
