import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import Navbar from './Navbar'

describe('Navbar Multi-Page Routing Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  const renderNavbar = (props = {}, initialRoute = '/') =>
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[initialRoute]}>
          <Navbar {...props} />
        </MemoryRouter>
      </AuthProvider>
    )

  it('renders brand logo and all primary multi-page navigation links in floating capsule', () => {
    const { container } = renderNavbar()

    expect(screen.getByText('ANAHITHA')).toBeDefined()

    const nav = container.querySelector('nav[aria-label="Main Navigation"]')
    expect(nav).toBeDefined()

    const links = Array.from(nav.querySelectorAll('a')).map((a) => a.getAttribute('href'))
    expect(links).toContain('/')
    expect(links).toContain('/about')
    expect(links).toContain('/features')
    expect(links).toContain('/how-it-works')
    expect(links).toContain('/safety')
  })

  it('triggers onOpenEmergency callback when Emergency button is clicked', () => {
    const onOpenEmergency = vi.fn()
    renderNavbar({ onOpenEmergency })

    const emergencyBtns = screen.getAllByRole('button', { name: /emergency/i })
    expect(emergencyBtns.length).toBeGreaterThanOrEqual(1)

    fireEvent.click(emergencyBtns[0])
    expect(onOpenEmergency).toHaveBeenCalledTimes(1)
  })

  it('opens and closes dropdown panel on hover/focus and dismisses on Escape', async () => {
    const { container } = renderNavbar()
    const nav = container.querySelector('nav[aria-label="Main Navigation"]')
    const aboutLink = Array.from(nav.querySelectorAll('a')).find((a) => a.textContent.includes('About'))
    expect(aboutLink).toBeDefined()

    // Hover to open dropdown
    await act(async () => {
      fireEvent.mouseEnter(aboutLink.closest('div'))
    })

    const dropdown = container.querySelector('#dropdown-panel-about')
    expect(dropdown).toBeDefined()
    expect(screen.getByText('Compassionate Health Discovery')).toBeDefined()
    expect(screen.getByText('Read About ANAHITHA')).toBeDefined()

    // Press Escape to close dropdown
    await act(async () => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })

    await waitFor(() => {
      expect(container.querySelector('#dropdown-panel-about')).toBeNull()
    })
  })

  it('toggles mobile menu drawer, displays accordion sections, and toggles accordion row', async () => {
    const { container } = renderNavbar()

    const toggleBtn = container.querySelector('button[aria-label="Open navigation menu"]')
    expect(toggleBtn).toBeDefined()
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')

    // Open drawer
    await act(async () => {
      fireEvent.click(toggleBtn)
    })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
    const drawer = container.querySelector('#mobile-nav-drawer')
    expect(drawer).toBeDefined()

    // Verify accordion rows exist in drawer
    const featuresBtn = screen.getByRole('button', { name: /features/i })
    expect(featuresBtn).toBeDefined()
    expect(featuresBtn.getAttribute('aria-expanded')).toBe('false')

    // Expand accordion row
    await act(async () => {
      fireEvent.click(featuresBtn)
    })
    expect(featuresBtn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Healthcare Companion Tools')).toBeDefined()
    expect(screen.getByText('View All Capabilities')).toBeDefined()

    // Press Escape to close drawer
    await act(async () => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
  })

  it('closes mobile drawer automatically when a navigation link is clicked', async () => {
    const { container } = renderNavbar()

    const toggleBtn = container.querySelector('button[aria-label="Open navigation menu"]')

    // Open drawer
    await act(async () => {
      fireEvent.click(toggleBtn)
    })
    expect(container.querySelector('#mobile-nav-drawer')).toBeDefined()

    // Find and click the Start Health Conversation button inside drawer
    const ctaLink = screen.getByRole('link', { name: /Start Health Conversation/i })
    await act(async () => {
      fireEvent.click(ctaLink)
    })

    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
  })

  it('locks body scroll when mobile drawer is open and restores previous overflow on close', async () => {
    document.body.style.overflow = 'visible'
    const { container } = renderNavbar()

    const toggleBtn = container.querySelector('button[aria-label="Open navigation menu"]')

    // Open
    await act(async () => {
      fireEvent.click(toggleBtn)
    })
    expect(document.body.style.overflow).toBe('hidden')

    // Close
    await act(async () => {
      fireEvent.click(toggleBtn)
    })
    expect(document.body.style.overflow).toBe('visible')
  })

  it('highlights the active section based on current location pathname', () => {
    const { container } = renderNavbar({}, '/about')
    const nav = container.querySelector('nav[aria-label="Main Navigation"]')
    const aboutLink = Array.from(nav.querySelectorAll('a')).find((a) => a.getAttribute('href') === '/about')
    expect(aboutLink?.className).toContain('font-bold')
  })
})
