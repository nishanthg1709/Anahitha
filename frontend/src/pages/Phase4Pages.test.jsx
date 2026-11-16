import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PrivacyPage from './PrivacyPage'
import SettingsPage from './SettingsPage'
import HistoryPage from './HistoryPage'
import DashboardPage from './DashboardPage'
import FloatingEmergencyButton from '../components/FloatingEmergencyButton'
import { AuthProvider } from '../context/AuthContext'

beforeEach(() => {
  window.confirm = vi.fn(() => true)
  window.HTMLElement.prototype.scrollIntoView = vi.fn()
  vi.restoreAllMocks()
})

describe('Phase 4 Pages: Privacy, Settings, and History', () => {
  it('PrivacyPage clearly states all mandatory transparency notices', () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>
    )

    // Educational scope notice
    expect(screen.getByText(/educational scope & non-clinical boundaries/i)).toBeDefined()
    // Do not share real health details
    expect(screen.getByText(/do not share real personal health details/i)).toBeDefined()
    // Data stored in Supabase
    expect(screen.getByText(/data stored in supabase/i)).toBeDefined()
    // Free-tier AI model prompt usage notice
    expect(screen.getByText(/free-tier ai service notice/i)).toBeDefined()
    expect(screen.getByText(/submitted prompts may be processed by google to improve services/i)).toBeDefined()
    // 112 emergency reminder
    expect(screen.getByText(/not for medical emergencies/i)).toBeDefined()
    // Voice recognition privacy notice
    expect(
      screen.getByText(/browser voice recognition may send your audio to your browser vendor's speech service/i)
    ).toBeDefined()
    // Data deletion login preservation notice
    expect(
      screen.getByText(/account email and login remain/i)
    ).toBeDefined()
  })

  it('SettingsPage renders "Delete All My Data" button and triggers modal confirmation', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </AuthProvider>
    )

    const deleteBtn = screen.getByRole('button', { name: /delete all my data/i })
    expect(deleteBtn).toBeDefined()

    // Clicking opens modal
    fireEvent.click(deleteBtn)
    expect(screen.getByText('Delete all data?')).toBeDefined()
    expect(screen.getByRole('button', { name: /yes, delete all/i })).toBeDefined()
  })

  it('HistoryPage lists conversations and expands them on click', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        conversations: [
          {
            id: 'conv-123',
            title: 'Sleep Routine Planning',
            mode: 'wellness',
            created_at: new Date().toISOString(),
            messages: [
              { sender: 'user', content: 'What is a good evening routine?' },
              { sender: 'anahitha', content: 'Dim lights 1 hour before sleep.' },
            ],
          },
        ],
      }),
    })

    render(
      <AuthProvider>
        <MemoryRouter>
          <HistoryPage />
        </MemoryRouter>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Sleep Routine Planning')).toBeDefined()
    })

    // Open conversation
    const openBtn = screen.getByRole('button', { name: /open/i })
    fireEvent.click(openBtn)

    // Expanded view should now show both messages
    expect(screen.getByText('What is a good evening routine?')).toBeDefined()
    expect(screen.getByText('Dim lights 1 hour before sleep.')).toBeDefined()
  })

  it('DashboardPage renders accessible links to Profile and Settings', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    )

    // Check header links
    const profileLinks = screen.getAllByRole('link', { name: /profile/i })
    expect(profileLinks.length).toBeGreaterThan(0)
    expect(profileLinks[0].getAttribute('href')).toBe('/profile')

    const settingsLinks = screen.getAllByRole('link', { name: /settings/i })
    expect(settingsLinks.length).toBeGreaterThan(0)
    expect(settingsLinks[0].getAttribute('href')).toBe('/settings')
  })

  it('FloatingEmergencyButton is hidden on /chat and /emergency to prevent UI overlap', () => {
    // Hidden on /chat
    const { unmount } = render(
      <MemoryRouter initialEntries={['/chat']}>
        <FloatingEmergencyButton />
      </MemoryRouter>
    )
    expect(screen.queryByRole('complementary', { name: /quick emergency helpline/i })).toBeNull()
    unmount()

    // Hidden on /emergency
    const { unmount: unmountEmergency } = render(
      <MemoryRouter initialEntries={['/emergency']}>
        <FloatingEmergencyButton />
      </MemoryRouter>
    )
    expect(screen.queryByRole('complementary', { name: /quick emergency helpline/i })).toBeNull()
    unmountEmergency()

    // Visible on /
    render(
      <MemoryRouter initialEntries={['/']}>
        <FloatingEmergencyButton />
      </MemoryRouter>
    )
    expect(screen.getByRole('complementary', { name: /quick emergency helpline/i })).toBeDefined()
  })
})

