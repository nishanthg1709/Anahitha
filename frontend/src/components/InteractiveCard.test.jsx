import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Sparkles } from 'lucide-react'
import InteractiveCard from './InteractiveCard'

describe('InteractiveCard (Option 2: Overlay Reveal)', () => {
  const defaultProps = {
    icon: Sparkles,
    badge: 'Multi-Turn Dialogue',
    title: 'AI Health Conversations',
    tagline: 'Empathetic Clinical Tone',
    description: 'Engage in continuous dialogue with Dr. Anahitha to explore everyday health topics.',
    detailText: 'Context-aware conversational flows maintain memory across dialogue turns.',
    keyPoints: ['Multi-turn context', 'Accessible analogies', 'Strict safe boundaries'],
    footerNote: 'Educational & Supportive',
  }

  it('renders default state correctly with title, badge, and short description', () => {
    render(<InteractiveCard {...defaultProps} />)

    expect(screen.getByText('AI Health Conversations')).toBeDefined()
    expect(screen.getByText('Multi-Turn Dialogue')).toBeDefined()
    expect(screen.getByText('Empathetic Clinical Tone')).toBeDefined()
    expect(screen.getByText(/Engage in continuous dialogue/i)).toBeDefined()
    expect(screen.getByText('Educational & Supportive')).toBeDefined()

    const card = screen.getByRole('button')
    expect(card.getAttribute('aria-expanded')).toBe('false')
  })

  it('toggles overlay reveal on click/tap and hides on second click/tap', () => {
    render(<InteractiveCard {...defaultProps} />)

    const card = screen.getByRole('button')
    expect(card.getAttribute('aria-expanded')).toBe('false')

    // First tap / click
    fireEvent.click(card)
    expect(card.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText(/Context-aware conversational flows maintain memory/i)).toBeDefined()
    expect(screen.getByText('Multi-turn context')).toBeDefined()
    expect(screen.getByText('Accessible analogies')).toBeDefined()

    // Second tap / click toggles back
    fireEvent.click(card)
    expect(card.getAttribute('aria-expanded')).toBe('false')
  })

  it('reveals on desktop mouseEnter and hides on mouseLeave', () => {
    render(<InteractiveCard {...defaultProps} />)

    const card = screen.getByRole('button')
    expect(card.getAttribute('aria-expanded')).toBe('false')

    fireEvent.mouseEnter(card)
    expect(card.getAttribute('aria-expanded')).toBe('true')

    fireEvent.mouseLeave(card)
    expect(card.getAttribute('aria-expanded')).toBe('false')
  })

  it('supports keyboard navigation via Enter, Space, and Escape', () => {
    render(<InteractiveCard {...defaultProps} />)

    const card = screen.getByRole('button')

    // Enter toggles
    fireEvent.keyDown(card, { key: 'Enter' })
    expect(card.getAttribute('aria-expanded')).toBe('true')

    // Escape closes
    fireEvent.keyDown(card, { key: 'Escape' })
    expect(card.getAttribute('aria-expanded')).toBe('false')

    // Space toggles
    fireEvent.keyDown(card, { key: ' ' })
    expect(card.getAttribute('aria-expanded')).toBe('true')

    // Space toggles closed
    fireEvent.keyDown(card, { key: ' ' })
    expect(card.getAttribute('aria-expanded')).toBe('false')
  })

  it('renders stepNumber format correctly for HowItWorks', () => {
    render(
      <InteractiveCard
        stepNumber="01"
        badge="Natural Conversation"
        title="Describe Your Symptoms"
        description="Share health questions with Dr. Anahitha."
        detailText="Colloquial terminology and multilingual phrasing."
      />
    )

    expect(screen.getByText('01')).toBeDefined()
    expect(screen.getByText('Natural Conversation')).toBeDefined()
    expect(screen.getByText('Describe Your Symptoms')).toBeDefined()
  })
})
