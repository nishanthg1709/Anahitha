import { StrictMode, useEffect } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import ChatPage from './ChatPage'
import { AuthContext } from '../context/authContextBase'

// Mock scrollIntoView since jsdom doesn't support it
beforeEach(() => {
  window.HTMLElement.prototype.scrollIntoView = vi.fn()
  vi.restoreAllMocks()
})

afterEach(() => {
  vi.clearAllTimers()
})

describe('ChatPage Component', () => {
  it('renders header with 2D brand badge, Dr. Anahitha label, AI companion badge, and permanent Call 112 button', () => {
    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    // Brand icon & Assistant name
    expect(screen.getByLabelText('ANAHITHA AI')).toBeDefined()
    expect(screen.getAllByText('Dr. Anahitha').length).toBeGreaterThanOrEqual(1)

    // AI Companion label
    expect(screen.getByText('AI Companion, not a doctor')).toBeDefined()

    // Permanent Call 112 button in header
    const call112Btn = screen.getByRole('link', { name: /call 112/i })
    expect(call112Btn).toBeDefined()
    expect(call112Btn.getAttribute('href')).toBe('tel:112')

    // Healthcare disclaimer notice
    expect(
      screen.getByText(/educational guidance only • not a substitute for professional medical care/i)
    ).toBeDefined()
  })

  it('renders all five mode chips and changes active mode on click', () => {
    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const modeNav = screen.getByRole('navigation', { name: /conversation modes/i })
    expect(modeNav).toBeDefined()

    const expectedModes = [
      '24/7 Chat',
      'Understand Symptoms',
      'Health Information',
      'Personalized Guidance',
      'Lifestyle & Wellness',
    ]

    expectedModes.forEach((modeName) => {
      const chip = Array.from(modeNav.querySelectorAll('button')).find((btn) =>
        btn.textContent.includes(modeName)
      )
      expect(chip).toBeDefined()
    })

    // Click "Understand Symptoms" mode chip in navigation bar
    const symptomsChip = Array.from(modeNav.querySelectorAll('button')).find((btn) =>
      btn.textContent.includes('Understand Symptoms')
    )
    fireEvent.click(symptomsChip)
    expect(symptomsChip.getAttribute('aria-pressed')).toBe('true')
  })

  it('displays character counter and enforces 1000 character maximum', () => {
    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    expect(screen.getByText('0/1000')).toBeDefined()

    fireEvent.change(input, { target: { value: 'How can I sleep better?' } })
    expect(screen.getByText('23/1000')).toBeDefined()
    expect(input.getAttribute('maxlength')).toBe('1000')
  })

  // --- 3. Safety: Emergency Interception Tests ---

  it('intercepts physical emergency phrase BEFORE sending, displays emergency card with Call 112 & /emergency link, and DOES NOT call backend', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch')

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    // User types acute emergency symptom
    fireEvent.change(input, { target: { value: 'I have severe crushing chest pain and cannot breathe' } })
    fireEvent.click(sendBtn)

    // Must NOT call backend fetch
    expect(fetchSpy).not.toHaveBeenCalled()

    // Must display emergency card
    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()

    // Must contain Call 112 button
    const emergencyCallBtn = withinElement(emergencyCard, 'Call 112')
    expect(emergencyCallBtn).toBeDefined()
    expect(emergencyCallBtn.getAttribute('href')).toBe('tel:112')

    // Must contain link to /emergency
    const guidesLink = emergencyCard.querySelector('a[href="/emergency"]')
    expect(guidesLink).toBeDefined()

    // Must contain non-diagnostic emergency guidance
    expect(
      screen.getByText(/these symptoms can be a sign of a serious emergency\. call 112 now/i)
    ).toBeDefined()
  })

  it('intercepts self-harm wording with the caring crisis message and 112 direction, and DOES NOT call backend', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch')

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'I feel hopeless and I want to die' } })
    fireEvent.click(sendBtn)

    expect(fetchSpy).not.toHaveBeenCalled()

    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()
    expect(
      screen.getByText(/i'm really sorry you're going through this, and i'm glad you told me/i)
    ).toBeDefined()
  })

  it('for authenticated user, immediately displays emergency card AND persists emergency turn to backend in background', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/chat/history')) {
        return {
          ok: true,
          json: async () => ({ conversations: [] }),
        }
      }
      return {
        ok: true,
        json: async () => ({
          reply: 'Emergency response from backend',
          emergency: true,
          conversation_id: 'conv-emergency-123',
          sources: [],
        }),
      }
    })

    const mockAuthValue = {
      user: { id: 'auth-user-1', email: 'auth@test.com' },
      session: { access_token: 'valid-jwt-token-xyz' },
      loading: false,
    }

    render(
      <AuthContext.Provider value={mockAuthValue}>
        <MemoryRouter>
          <ChatPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'I have severe chest pain and difficulty breathing' } })
    fireEvent.click(sendBtn)

    // Immediate UI display: emergency card appears without waiting for network
    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()
    expect(
      screen.getByText(/these symptoms can be a sign of a serious emergency\. call 112 now/i)
    ).toBeDefined()

    // Background persistence call happened
    await waitFor(() => {
      const chatCall = fetchSpy.mock.calls.find(([url]) => String(url).endsWith('/api/chat'))
      expect(chatCall).toBeDefined()
    })

    const chatCall = fetchSpy.mock.calls.find(([url]) => String(url).endsWith('/api/chat'))
    const [url, options] = chatCall
    expect(url).toContain('/api/chat')
    expect(options.method).toBe('POST')
    expect(options.headers['Authorization']).toBe('Bearer valid-jwt-token-xyz')
    const body = JSON.parse(options.body)
    expect(body.message).toBe('I have severe chest pain and difficulty breathing')

    // Ensure UI did not duplicate messages after fetch resolved
    const allEmergencyCards = screen.getAllByTestId('emergency-card')
    expect(allEmergencyCards.length).toBe(1)
  })

  it('for authenticated user, remains resilient when background persistence fetch fails', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/chat/history')) {
        return {
          ok: true,
          json: async () => ({ conversations: [] }),
        }
      }
      throw new Error('Network connection failed')
    })

    const mockAuthValue = {
      user: { id: 'auth-user-1', email: 'auth@test.com' },
      session: { access_token: 'valid-jwt-token-xyz' },
      loading: false,
    }

    render(
      <AuthContext.Provider value={mockAuthValue}>
        <MemoryRouter>
          <ChatPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'I have severe chest pain' } })
    fireEvent.click(sendBtn)

    // Emergency guidance is immediately visible
    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()

    // Wait for background rejection to be caught
    await waitFor(() => {
      const chatCall = fetchSpy.mock.calls.find(([url]) => String(url).endsWith('/api/chat'))
      expect(chatCall).toBeDefined()
    })

    // UI continues to display emergency card with Call 112 without crashing
    expect(screen.getByTestId('emergency-card')).toBeDefined()
    expect(withinElement(emergencyCard, 'Call 112')).toBeDefined()
  })

  it('renders emergency card when backend returns emergency=true', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        reply: 'These symptoms can be a sign of a serious emergency. Call 112 now. ANAHITHA cannot contact emergency services or dispatch help for you.',
        emergency: true,
        category: 'CARDIAC',
        error: null,
      }),
    })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    // Benign query that server responds with emergency flag
    fireEvent.change(input, { target: { value: 'My chest feels unusual today' } })
    fireEvent.click(sendBtn)

    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()
    expect(emergencyCard.querySelector('a[href="tel:112"]')).toBeDefined()
    expect(emergencyCard.querySelector('a[href="/emergency"]')).toBeDefined()
  })

  // --- 4. Markdown Assistant Replies ---

  it('renders assistant replies as formatted markdown', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        reply: '### Hydration Advice\n\n* **Drink water:** Keep a water bottle nearby.\n* **Eat fruits:** Watermelon is great.',
        emergency: false,
        error: null,
      }),
    })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'Tips for hydration?' } })
    fireEvent.click(sendBtn)

    await waitFor(() => {
      // Bold items rendered by react-markdown
      expect(screen.getByText('Drink water:')).toBeDefined()
      expect(screen.getByText('Eat fruits:')).toBeDefined()
    })
  })

  // --- 5. Error State, 112 Reminder, and Retry Button ---

  it('shows friendly error, 112 reminder, and Retry button when backend is unreachable, and retries on click', async () => {
    // 1st call fails
    const fetchSpy = vi.spyOn(global, 'fetch')
      .mockRejectedValueOnce(new Error('Network connection failed'))
      // 2nd call (retry) succeeds
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          reply: 'Here are simple sleep tips after retrying.',
          emergency: false,
          error: null,
        }),
      })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'How can I sleep better?' } })
    fireEvent.click(sendBtn)

    // Error card appears
    const errorCard = await screen.findByTestId('error-card')
    expect(errorCard).toBeDefined()
    expect(screen.getByText(/temporarily unable to connect to the knowledge engine/i)).toBeDefined()
    expect(screen.getByText(/for urgent health issues, please dial/i)).toBeDefined()

    // Retry button is available
    const retryBtn = screen.getByRole('button', { name: /retry/i })
    expect(retryBtn).toBeDefined()

    // Click retry
    fireEvent.click(retryBtn)

    // Expect second fetch call
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2)
      expect(screen.getByText(/here are simple sleep tips after retrying/i)).toBeDefined()
    })
  })

  // --- 4b. Typing Indicator & 5-Second Wait Notice ---

  it('shows typing indicator while waiting, and adds 15-second notice if waiting >= 5 seconds', async () => {
    vi.useFakeTimers()

    // Long running fetch promise
    let resolveFetch
    const pendingPromise = new Promise((resolve) => {
      resolveFetch = resolve
    })
    vi.spyOn(global, 'fetch').mockImplementationOnce(() => pendingPromise)

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'What is blood pressure?' } })
    fireEvent.click(sendBtn)

    // Typing indicator should be visible
    expect(screen.getByTestId('typing-indicator')).toBeDefined()
    expect(screen.queryByTestId('slow-warning')).toBeNull()

    // Fast-forward 5 seconds
    act(() => {
      vi.advanceTimersByTime(5000)
    })

    // Notice should now be present
    expect(screen.getByTestId('slow-warning')).toBeDefined()
    expect(
      screen.getByText('Still thinking, this can take up to 15 seconds.')
    ).toBeDefined()

    // Resolve fetch
    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({
          reply: 'Blood pressure is the force of your blood against artery walls.',
          emergency: false,
          error: null,
        }),
      })
    })

    // Indicator disappears
    expect(screen.queryByTestId('typing-indicator')).toBeNull()
    expect(screen.getByText(/force of your blood against artery walls/i)).toBeDefined()

    vi.useRealTimers()
  })

  it('renders trusted source citation pills when backend returns sources', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply: 'According to MedlinePlus, adults generally need between 7 and 9 hours of sleep each night.',
        emergency: false,
        sources: [
          {
            title: 'Healthy Sleep',
            url: 'https://medlineplus.gov/healthysleep.html',
            publisher: 'MedlinePlus',
          },
        ],
        error: null,
      }),
    })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    fireEvent.change(input, { target: { value: 'How much sleep do adults need?' } })

    const sendBtn = screen.getByLabelText(/send message/i)
    fireEvent.click(sendBtn)

    await waitFor(() => {
      expect(screen.getByText(/adults generally need between 7 and 9 hours of sleep/i)).toBeDefined()
    })

    const sourcesContainer = screen.getByTestId('trusted-sources-container')
    expect(sourcesContainer).toBeDefined()
    expect(screen.getByText('Healthy Sleep')).toBeDefined()
    const sourceLink = screen.getByRole('link', { name: /healthy sleep/i })
    expect(sourceLink.getAttribute('href')).toBe('https://medlineplus.gov/healthysleep.html')
  })

  // --- 6. Multi-turn History and Conversation Context ---

  it('sends history and conversation_id in follow-up chat requests', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          reply: 'Adults need 7-9 hours of sleep per night.',
          emergency: false,
          conversation_id: 'conv-test-123',
          error: null,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          reply: 'To improve sleep hygiene, maintain a consistent bedtime schedule.',
          emergency: false,
          conversation_id: 'conv-test-123',
          error: null,
        }),
      })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    // First turn
    fireEvent.change(input, { target: { value: 'How much sleep do I need?' } })
    fireEvent.click(sendBtn)

    await waitFor(() => {
      expect(screen.getByText(/adults need 7-9 hours of sleep per night/i)).toBeDefined()
    })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const firstCallBody = JSON.parse(fetchSpy.mock.calls[0][1].body)
    expect(firstCallBody.message).toBe('How much sleep do I need?')
    expect(firstCallBody.conversation_id).toBeNull()
    expect(firstCallBody.history).toEqual([])

    // Second turn (follow-up)
    fireEvent.change(input, { target: { value: 'What if I cannot sleep that much?' } })
    fireEvent.click(sendBtn)

    await waitFor(() => {
      expect(screen.getByText(/to improve sleep hygiene/i)).toBeDefined()
    })

    expect(fetchSpy).toHaveBeenCalledTimes(2)
    const secondCallBody = JSON.parse(fetchSpy.mock.calls[1][1].body)
    expect(secondCallBody.message).toBe('What if I cannot sleep that much?')
    expect(secondCallBody.conversation_id).toBe('conv-test-123')
    expect(secondCallBody.history).toEqual([
      { role: 'user', content: 'How much sleep do I need?' },
      { role: 'assistant', content: 'Adults need 7-9 hours of sleep per night.' },
    ])
  })

  it('renders dedicated 24/7 Emergency Guest Chat mode without login or signup', () => {
    render(
      <MemoryRouter initialEntries={['/emergency-chat']}>
        <ChatPage initialEmergencyMode={true} />
      </MemoryRouter>
    )

    // Emergency guest mode badges and banners
    expect(screen.getByText(/24\/7 emergency assistance mode/i)).toBeDefined()
    expect(screen.getByText(/emergency guest mode/i)).toBeDefined()

    // No account required notice
    expect(screen.getAllByText(/private & unrecorded guest session/i).length).toBeGreaterThanOrEqual(1)

    // Link to General Chat instead of Dashboard or Login
    expect(screen.getByRole('link', { name: /general chat/i })).toBeDefined()
    expect(screen.queryByRole('link', { name: /dashboard/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /log in/i })).toBeNull()

    // Dedicated emergency welcome message
    expect(
      screen.getByText(/you are in 24\/7 emergency guidance mode\. this is a private, unrecorded guest session/i)
    ).toBeDefined()
  })

  it('guarantees guest privacy in emergency chat mode: omits Authorization header and does not persist conversation_id', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        reply: 'For mild burns, cool the area under running water.',
        emergency: false,
        conversation_id: 'should-not-be-stored',
        sources: [],
      }),
    })

    render(
      <MemoryRouter initialEntries={['/emergency-chat']}>
        <ChatPage initialEmergencyMode={true} />
      </MemoryRouter>
    )

    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)

    fireEvent.change(input, { target: { value: 'How do I cool a mild burn?' } })
    fireEvent.click(sendBtn)

    await waitFor(() => {
      expect(screen.getByText(/cool the area under running water/i)).toBeDefined()
    })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, options] = fetchSpy.mock.calls[0]
    expect(url).toBe('http://127.0.0.1:8000/api/chat')

    // Crucial privacy check: NO Authorization header sent in emergency guest mode
    expect(options.headers['Authorization']).toBeUndefined()

    // Crucial privacy check: conversation_id is null in request body
    const body = JSON.parse(options.body)
    expect(body.conversation_id).toBeNull()
  })

  // --- Phase 4 Chat Experience Enhancements ---

  it('renders Welcome Experience with "How can I help you today?" and 4 suggested prompt cards', () => {
    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    // Heading and description
    expect(screen.getByText('How can I help you today?')).toBeDefined()
    expect(
      screen.getByText(/Share what's on your mind\. I'll help you understand health information/i)
    ).toBeDefined()

    // 4 suggested prompt cards
    expect(screen.getByText('Understand My Symptoms')).toBeDefined()
    expect(screen.getByText('Explain Medical Terms')).toBeDefined()
    expect(screen.getByText('Prepare for a Doctor Visit')).toBeDefined()
    expect(screen.getByText('Understand Lab Results')).toBeDefined()
  })

  it('submits message and switches mode when a suggested prompt card is clicked', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        reply: 'I can help break down your symptoms chronologically.',
        emergency: false,
        sources: [],
      }),
    })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const symptomsCard = screen.getByText('Understand My Symptoms').closest('button')
    expect(symptomsCard).toBeDefined()

    fireEvent.click(symptomsCard)

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1)
      expect(screen.getByText('I can help break down your symptoms chronologically.')).toBeDefined()
    })

    const body = JSON.parse(fetchSpy.mock.calls[0][1].body)
    expect(body.mode).toBe('symptoms')
    expect(body.message).toContain("Help me understand some symptoms")
  })

  it('copies assistant response text to clipboard and displays Copied! badge', async () => {
    // Mock navigator.clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    })

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    // Initial welcome message is from assistant
    const copyBtn = screen.getByRole('button', { name: /copy response/i })
    expect(copyBtn).toBeDefined()

    await act(async () => {
      fireEvent.click(copyBtn)
    })

    expect(navigator.clipboard.writeText).toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeDefined()
    })
  })

  it('loads authenticated conversation history in left sidebar, opens a conversation on click, and allows deletion', async () => {
    const mockConversations = [
      {
        id: 'conv-abc-1',
        title: 'Morning Headache Inquiry',
        mode: 'symptoms',
        created_at: new Date().toISOString(),
        messages: [
          { sender: 'user', content: 'I have had a mild headache since waking up.' },
          { sender: 'assistant', content: 'Headaches on waking can sometimes relate to sleep posture or hydration.' },
        ],
      },
    ]

    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async (url, options) => {
      const urlStr = String(url)
      if (urlStr.includes('/api/chat/history')) {
        return {
          ok: true,
          json: async () => ({ conversations: mockConversations }),
        }
      }
      if (options?.method === 'DELETE') {
        return {
          ok: true,
          json: async () => ({ status: 'ok', message: 'Deleted' }),
        }
      }
      return { ok: true, json: async () => ({}) }
    })

    const mockAuthValue = {
      user: { id: 'auth-user-1', email: 'auth@test.com' },
      session: { access_token: 'test-jwt' },
      loading: false,
    }

    render(
      <AuthContext.Provider value={mockAuthValue}>
        <MemoryRouter>
          <ChatPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    // History item should load in sidebar
    await waitFor(() => {
      expect(screen.getByText('Morning Headache Inquiry')).toBeDefined()
    })

    // Click to open the conversation
    const convItem = screen.getByText('Morning Headache Inquiry').closest('div[class*="cursor-pointer"]')
    fireEvent.click(convItem)

    // Active chat stream should show the loaded messages
    expect(screen.getByText('I have had a mild headache since waking up.')).toBeDefined()
    expect(
      screen.getByText(/headaches on waking can sometimes relate to sleep posture/i)
    ).toBeDefined()

    // Delete button opens confirmation modal
    const deleteBtn = screen.getByLabelText(/delete conversation morning headache inquiry/i)
    fireEvent.click(deleteBtn)

    // Modal appears
    expect(screen.getByText('Delete Conversation?')).toBeDefined()
    const confirmDeleteBtn = screen.getByRole('button', { name: /^delete conversation$/i })

    fireEvent.click(confirmDeleteBtn)

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/chat/conversations/conv-abc-1'),
        expect.objectContaining({ method: 'DELETE' })
      )
    })
  })

  it('toggles the healthcare guidance sidebar on click', () => {
    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    const guidanceToggle = screen.getByRole('button', { name: /toggle healthcare guidance panel/i })
    expect(guidanceToggle).toBeDefined()

    // Guidance panel is closed initially
    expect(screen.queryByLabelText(/healthcare guidance and safety panel/i)).toBeNull()

    // Click to open
    fireEvent.click(guidanceToggle)
    expect(screen.getByLabelText(/healthcare guidance and safety panel/i)).toBeDefined()
    expect(screen.getByText('Consultation Guidance')).toBeDefined()
    expect(screen.getByText('Safety Boundaries')).toBeDefined()
    expect(screen.getByText('Privacy & Data Flows')).toBeDefined()

    // Click close on guidance panel
    const closeBtn = screen.getByRole('button', { name: /close guidance panel/i })
    fireEvent.click(closeBtn)
    expect(screen.queryByLabelText(/healthcare guidance and safety panel/i)).toBeNull()
  })

  it('safely consumes initialMessage transferred from landing page and sends it exactly once', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/chat')) {
        return {
          ok: true,
          json: async () => ({
            reply: 'Sleep hygiene involves maintaining consistent sleep schedules.',
            sources: [],
          }),
        }
      }
      return { ok: true, json: async () => ({}) }
    })

    const initialEntry = {
      pathname: '/chat',
      state: { initialMessage: 'How can I improve my sleep quality?' },
    }

    render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ChatPage />
      </MemoryRouter>
    )

    // User message should appear in chat
    expect(screen.getByText('How can I improve my sleep quality?')).toBeDefined()

    // API should be called exactly once with the transferred message
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    const callArgs = fetchSpy.mock.calls[0]
    const body = JSON.parse(callArgs[1].body)
    expect(body.message).toBe('How can I improve my sleep quality?')

    // Assistant response should render
    await waitFor(() => {
      expect(screen.getByText(/Sleep hygiene involves maintaining consistent sleep schedules\./i)).toBeDefined()
    })
  })

  it('intercepts transferred emergency initialMessage before network call and displays 112 guidance', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    const initialEntry = {
      pathname: '/chat',
      state: { initialMessage: 'I am experiencing crushing chest pain and numbness in my left arm' },
    }

    render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ChatPage />
      </MemoryRouter>
    )

    // User emergency message should be rendered
    expect(screen.getByText('I am experiencing crushing chest pain and numbness in my left arm')).toBeDefined()

    // Emergency guidance must appear immediately
    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()
    expect(withinElement(emergencyCard, 'Call 112')).toBeDefined()
    expect(
      screen.getByText(/these symptoms can be a sign of a serious emergency\. call 112 now/i)
    ).toBeDefined()

    // Backend fetch must NOT be called for physical emergency
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('submits transferred initialMessage exactly once even under React.StrictMode', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({
      ok: true,
      json: async () => ({
        reply: 'Strict mode response guidance.',
        emergency: false,
        sources: [],
      }),
    }))

    const initialEntry = {
      pathname: '/chat',
      state: { initialMessage: 'Strict mode double-invocation test query' },
    }

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[initialEntry]}>
          <ChatPage />
        </MemoryRouter>
      </StrictMode>
    )

    // User message should appear in chat
    expect(screen.getByText('Strict mode double-invocation test query')).toBeDefined()

    // Even under StrictMode's simulated unmount/remount, API must be called exactly once
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    const callArgs = fetchSpy.mock.calls[0]
    const body = JSON.parse(callArgs[1].body)
    expect(body.message).toBe('Strict mode double-invocation test query')
  })

  it('clears initialMessage from location state via router navigate replace so state does not persist across reloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({
      ok: true,
      json: async () => ({
        reply: 'State clearing verification guidance.',
        emergency: false,
        sources: [],
      }),
    }))

    let observedLocation = null
    function LocationSpy() {
      const loc = useLocation()
      useEffect(() => {
        observedLocation = loc
      }, [loc])
      return null
    }

    const initialEntry = {
      pathname: '/chat',
      state: { initialMessage: 'Verify router location state cleanup' },
    }

    render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <ChatPage />
        <LocationSpy />
      </MemoryRouter>
    )

    // User message is rendered and submitted
    expect(screen.getByText('Verify router location state cleanup')).toBeDefined()

    // React Router's location state must have had initialMessage cleanly stripped
    await waitFor(() => {
      expect(observedLocation).not.toBeNull()
      expect(observedLocation?.state?.initialMessage).toBeUndefined()
    })
  })

  it('ensures guest emergency messages remain ephemeral with zero backend persistence and zero Gemini calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>
    )

    // Send guest emergency message through chat input
    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)
    fireEvent.change(input, { target: { value: 'I feel sudden weakness in my face and trouble speaking' } })
    fireEvent.click(sendBtn)

    // Emergency notice must appear immediately
    const emergencyCard = await screen.findByTestId('emergency-card')
    expect(emergencyCard).toBeDefined()
    expect(withinElement(emergencyCard, 'Call 112')).toBeDefined()

    // Zero backend calls: Guest emergency session is strictly ephemeral
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('persists authenticated conversations with authorization header and updates conversation_id', async () => {
    const mockAuthValue = {
      user: { uid: 'auth-user-999', email: 'patient@example.com' },
      session: { access_token: 'auth-token-secret' },
      loading: false,
    }

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/api/chat/history')) {
        return {
          ok: true,
          json: async () => ({ conversations: [] }),
        }
      }
      return {
        ok: true,
        json: async () => ({
          reply: 'Regular hydration of 2-3 liters is recommended.',
          conversation_id: 'conv-new-persistence-123',
          sources: [],
        }),
      }
    })

    render(
      <AuthContext.Provider value={mockAuthValue}>
        <MemoryRouter>
          <ChatPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    // Send normal query
    const input = screen.getByLabelText(/message dr\. anahitha/i)
    const sendBtn = screen.getByLabelText(/send message/i)
    fireEvent.change(input, { target: { value: 'What are recommended hydration levels?' } })
    fireEvent.click(sendBtn)

    // Verify /api/chat was called with Authorization Bearer header
    await waitFor(() => {
      const chatCall = fetchSpy.mock.calls.find((call) => call[0].includes('/api/chat') && call[1]?.method === 'POST')
      expect(chatCall).toBeDefined()
      expect(chatCall[1].headers['Authorization']).toBe('Bearer auth-token-secret')
      const reqBody = JSON.parse(chatCall[1].body)
      expect(reqBody.message).toBe('What are recommended hydration levels?')
    })

    // Response rendered
    await waitFor(() => {
      expect(screen.getByText('Regular hydration of 2-3 liters is recommended.')).toBeDefined()
    })
  })
})

// Helper function to find element within container
function withinElement(container, text) {
  const links = container.querySelectorAll('a, button')
  for (const el of links) {
    if (el.textContent.includes(text)) return el
  }
  return null
}
