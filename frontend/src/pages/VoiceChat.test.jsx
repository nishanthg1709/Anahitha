import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChatPage from './ChatPage'
import { AuthProvider } from '../context/AuthContext'

function renderChat() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ChatPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Speech-to-Text Voice Input Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.HTMLElement.prototype.scrollIntoView = vi.fn()
    window.fetch = vi.fn()

    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
  })

  afterEach(() => {
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
  })

  it('shows unsupported note when SpeechRecognition is unavailable in the browser', () => {
    renderChat()

    expect(
      screen.getByText("Voice input isn't supported in this browser, but you can always type.")
    ).toBeDefined()
    expect(screen.queryByTestId('mic-button')).toBeNull()
  })

  it('renders mic button and toggles listening when SpeechRecognition is supported', () => {
    const mockStart = vi.fn(function () {
      if (this.onstart) this.onstart()
    })
    const mockStop = vi.fn(function () {
      if (this.onend) this.onend()
    })

    window.SpeechRecognition = vi.fn().mockImplementation(function () {
      this.start = mockStart
      this.stop = mockStop
      this.abort = vi.fn()
    })

    renderChat()

    const micButton = screen.getByTestId('mic-button')
    expect(micButton).toBeDefined()

    // Click mic to start listening
    act(() => {
      fireEvent.click(micButton)
    })
    expect(mockStart).toHaveBeenCalled()
    expect(screen.getByText(/Listening... speak clearly in English/i)).toBeDefined()

    // Click stop on listening indicator
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /^stop$/i }))
    })
    expect(mockStop).toHaveBeenCalled()
  })

  it('shows polite note when microphone permission is denied', () => {
    window.SpeechRecognition = vi.fn().mockImplementation(function () {
      this.start = vi.fn(function () {
        if (this.onerror) {
          this.onerror({ error: 'not-allowed' })
        }
      })
      this.stop = vi.fn()
      this.abort = vi.fn()
    })

    renderChat()

    const micButton = screen.getByTestId('mic-button')
    act(() => {
      fireEvent.click(micButton)
    })

    expect(
      screen.getByText(/Microphone access was blocked. You can still type your message./i)
    ).toBeDefined()
  })

  it('converts recognized speech into text and places it directly into the chat input', () => {
    let capturedRecognition = null
    window.SpeechRecognition = vi.fn().mockImplementation(function () {
      this.start = vi.fn()
      this.stop = vi.fn()
      this.abort = vi.fn()
      capturedRecognition = this
    })

    renderChat()

    const micButton = screen.getByTestId('mic-button')
    act(() => {
      fireEvent.click(micButton)
    })

    // Simulate voice recognizing user speech
    act(() => {
      capturedRecognition.onresult({
        results: [[{ transcript: 'I have had a mild headache since yesterday' }]],
      })
    })

    // Verify transcript is placed in the chat input textbox
    const input = screen.getByRole('textbox', { name: /Message Dr. Anahitha/i })
    expect(input.value).toBe('I have had a mild headache since yesterday')

    // Verify message was not auto-sent before user submits
    expect(screen.queryByText('I have had a mild headache since yesterday')).toBeNull()

    // User can send the transcribed text normally
    act(() => {
      fireEvent.submit(input.closest('form'))
    })

    // Now message is sent and appears in conversation
    expect(screen.getByText('I have had a mild headache since yesterday')).toBeDefined()
  })

  it('verifies ANAHITHA responds with text only and no TTS or voice playback buttons exist', () => {
    renderChat()

    // Welcome message is present
    expect(screen.getByText(/Hello, I am Dr. Anahitha/i)).toBeDefined()

    // Assert NO Text-to-Speech or Read Aloud buttons exist in DOM
    expect(screen.queryByTestId('tts-button-welcome')).toBeNull()
    const allButtons = screen.getAllByRole('button')
    const hasReadAloudButton = allButtons.some((b) =>
      b.getAttribute('aria-label')?.toLowerCase().includes('read aloud')
    )
    expect(hasReadAloudButton).toBe(false)
  })

  it('allows emergency text to be detected and displayed properly when sent from transcribed input', () => {
    let capturedRecognition = null
    window.SpeechRecognition = vi.fn().mockImplementation(function () {
      this.start = vi.fn()
      this.stop = vi.fn()
      this.abort = vi.fn()
      capturedRecognition = this
    })

    renderChat()

    const micButton = screen.getByTestId('mic-button')
    act(() => {
      fireEvent.click(micButton)
    })

    // Simulate speech-to-text with emergency symptoms
    act(() => {
      capturedRecognition.onresult({
        results: [[{ transcript: 'someone collapsed and is unresponsive' }]],
      })
    })

    const input = screen.getByRole('textbox', { name: /Message Dr. Anahitha/i })
    expect(input.value).toBe('someone collapsed and is unresponsive')

    // Submit the message
    act(() => {
      fireEvent.submit(input.closest('form'))
    })

    // Emergency card is displayed
    expect(screen.getByTestId('emergency-card')).toBeDefined()
    expect(screen.getAllByRole('link', { name: /call 112/i })[0]).toBeDefined()

    // Verify no voice playback button on the emergency card
    const emergencyCard = screen.getByTestId('emergency-card')
    const emergencyButtons = emergencyCard.querySelectorAll('button')
    const hasVoicePlayback = Array.from(emergencyButtons).some((b) =>
      b.getAttribute('aria-label')?.toLowerCase().includes('read aloud')
    )
    expect(hasVoicePlayback).toBe(false)
  })
})
