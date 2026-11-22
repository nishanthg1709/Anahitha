import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

// Hoisted mock state holders for Vitest
const { MockGoogleAuthProvider, mockGetIdToken } = vi.hoisted(() => {
  const mockGetIdToken = vi.fn().mockResolvedValue('mock-firebase-id-token-123')
  class MockGoogleAuthProvider {
    constructor() {
      this.customParams = {}
    }
    setCustomParameters(params) {
      this.customParams = params
    }
  }
  return { MockGoogleAuthProvider, mockGetIdToken }
})

let authStateCallback = null

vi.mock('firebase/auth', () => ({
  onIdTokenChanged: vi.fn((_auth, callback) => {
    authStateCallback = callback
    // Initial emission: null (guest)
    callback(null)
    return vi.fn() // unsubscribe
  }),
  signInWithEmailAndPassword: vi.fn().mockImplementation(async (_auth, email, password) => {
    if (password === 'wrong-password') {
      const err = new Error('Wrong password')
      err.code = 'auth/wrong-password'
      throw err
    }
    return {
      user: {
        uid: 'fb-user-123',
        email,
        displayName: 'Alex Smith',
        photoURL: null,
        getIdToken: mockGetIdToken,
      },
    }
  }),
  createUserWithEmailAndPassword: vi.fn().mockImplementation(async (_auth, email, password) => {
    if (email === 'existing@example.com') {
      const err = new Error('Email in use')
      err.code = 'auth/email-already-in-use'
      throw err
    }
    return {
      user: {
        uid: 'fb-new-user-456',
        email,
        displayName: '',
        photoURL: null,
        getIdToken: mockGetIdToken,
      },
    }
  }),
  signInWithPopup: vi.fn().mockImplementation(async (_auth, _provider) => {
    return {
      user: {
        uid: 'google-user-789',
        email: 'google.user@example.com',
        displayName: 'Google User',
        photoURL: 'https://lh3.googleusercontent.com/photo.jpg',
        getIdToken: mockGetIdToken,
      },
    }
  }),
  GoogleAuthProvider: MockGoogleAuthProvider,
  updateProfile: vi.fn().mockImplementation(async (user, { displayName }) => {
    user.displayName = displayName
  }),
  sendPasswordResetEmail: vi.fn().mockImplementation(async (_auth, email) => {
    if (email === 'notfound@example.com') {
      const err = new Error('User not found')
      err.code = 'auth/user-not-found'
      throw err
    }
    if (email === 'error@example.com') {
      const err = new Error('Too many requests')
      err.code = 'auth/too-many-requests'
      throw err
    }
    return undefined
  }),
  signOut: vi.fn().mockResolvedValue(undefined),
  browserLocalPersistence: {},
  setPersistence: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../lib/firebase', () => ({
  auth: { currentUser: null },
  googleProvider: new MockGoogleAuthProvider(),
  isFirebaseConfigured: true,
}))

import { AuthProvider, normalizeFirebaseUser, formatAuthError } from './AuthContext'
import { AuthContext } from './authContextBase'
import { useAuth } from '../hooks/useAuth'
import ProtectedRoute from '../components/ProtectedRoute'
import LoginPage from '../pages/LoginPage'
import SignupPage from '../pages/SignupPage'
import DashboardPage from '../pages/DashboardPage'
import ProfilePage from '../pages/ProfilePage'
import { signInWithPopup, sendPasswordResetEmail } from 'firebase/auth'

function TestComponent() {
  const { user, session, isGuest, signIn, signUp, signInWithGoogle, resetPassword, signOut } = useAuth()
  return (
    <div>
      <span data-testid="auth-status">{isGuest ? 'Guest' : `User: ${user?.email}`}</span>
      <span data-testid="user-id">{user?.id || 'none'}</span>
      <span data-testid="user-uid">{user?.uid || 'none'}</span>
      <span data-testid="user-display">{user?.user_metadata?.display_name || user?.displayName || 'none'}</span>
      <span data-testid="user-photo">{user?.photoURL || 'none'}</span>
      <span data-testid="access-token">{session?.access_token || 'none'}</span>
      <button onClick={() => signIn({ email: 'alex@example.com', password: 'password123' })}>
        Log In Test
      </button>
      <button onClick={() => signIn({ email: 'alex@example.com', password: 'wrong-password' })}>
        Log In Fail
      </button>
      <button onClick={() => signUp({ email: 'jane@example.com', password: 'password123', displayName: 'Jane Doe' })}>
        Sign Up Test
      </button>
      <button onClick={() => signInWithGoogle()}>
        Google Sign In Test
      </button>
      <button onClick={() => resetPassword('alex@example.com')}>
        Reset Password Test
      </button>
      <button onClick={() => signOut()}>Log Out Test</button>
    </div>
  )
}

describe('AuthContext and Protected Routes with Firebase', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('initializes as guest and allows guest access', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    expect(screen.getByTestId('auth-status').textContent).toBe('Guest')
    expect(screen.getByTestId('access-token').textContent).toBe('none')
    expect(screen.getByTestId('user-id').textContent).toBe('none')
  })

  it('allows sign-in and updates user and session state with real Firebase ID token', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /log in test/i }))

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('User: alex@example.com')
      expect(screen.getByTestId('user-id').textContent).toBe('fb-user-123')
      expect(screen.getByTestId('user-uid').textContent).toBe('fb-user-123')
      expect(screen.getByTestId('user-display').textContent).toBe('Alex Smith')
      expect(screen.getByTestId('access-token').textContent).toBe('mock-firebase-id-token-123')
    })
  })

  it('allows sign-up, updates display name, and sets session', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /sign up test/i }))

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('User: jane@example.com')
      expect(screen.getByTestId('user-id').textContent).toBe('fb-new-user-456')
      expect(screen.getByTestId('user-display').textContent).toBe('Jane Doe')
      expect(screen.getByTestId('access-token').textContent).toBe('mock-firebase-id-token-123')
    })
  })

  it('allows Google sign-in and updates user and session state with real Firebase ID token', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /google sign in test/i }))

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('User: google.user@example.com')
      expect(screen.getByTestId('user-id').textContent).toBe('google-user-789')
      expect(screen.getByTestId('user-uid').textContent).toBe('google-user-789')
      expect(screen.getByTestId('user-display').textContent).toBe('Google User')
      expect(screen.getByTestId('user-photo').textContent).toBe('https://lh3.googleusercontent.com/photo.jpg')
      expect(screen.getByTestId('access-token').textContent).toBe('mock-firebase-id-token-123')
    })
  })

  it('allows sign-out and cleanly restores guest state', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    // Sign in first
    fireEvent.click(screen.getByRole('button', { name: /log in test/i }))
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('User: alex@example.com')
    })

    // Sign out
    fireEvent.click(screen.getByRole('button', { name: /log out test/i }))
    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('Guest')
      expect(screen.getByTestId('access-token').textContent).toBe('none')
    })
  })

  it('updates session when onIdTokenChanged fires with refreshed token', async () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    )

    const refreshedUser = {
      uid: 'refreshed-user-789',
      email: 'refreshed@example.com',
      displayName: 'Refreshed User',
      photoURL: null,
      getIdToken: vi.fn().mockResolvedValue('new-refreshed-id-token-456'),
    }

    // Trigger onIdTokenChanged with refreshed user
    await act(async () => {
      if (authStateCallback) {
        await authStateCallback(refreshedUser)
      }
    })

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('User: refreshed@example.com')
      expect(screen.getByTestId('user-id').textContent).toBe('refreshed-user-789')
      expect(screen.getByTestId('access-token').textContent).toBe('new-refreshed-id-token-456')
    })
  })

  it('ProtectedRoute redirects unauthenticated guests to /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div data-testid="login-view">Login Required</div>} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div data-testid="dashboard-view">Protected Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByTestId('login-view')).toBeDefined()
    expect(screen.queryByTestId('dashboard-view')).toBeNull()
  })

  it('LoginPage renders email/password fields, "Continue with Google" button, and guest link', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByPlaceholderText('you@example.com')).toBeDefined()
    expect(screen.getByPlaceholderText('••••••••')).toBeDefined()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeDefined()
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeDefined()
    expect(screen.getByText(/continue as guest/i)).toBeDefined()

    const call112 = screen.getByRole('link', { name: /emergency 112/i })
    expect(call112).toBeDefined()
    expect(call112.getAttribute('href')).toBe('tel:112')
  })

  it('LoginPage triggers Google sign-in and navigates on success', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<div data-testid="dashboard-view">Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    const googleBtn = screen.getByRole('button', { name: /continue with google/i })
    fireEvent.click(googleBtn)

    await waitFor(() => {
      expect(screen.getByTestId('dashboard-view')).toBeDefined()
    })
  })

  it('SignupPage renders display name, email, password fields, and "Continue with Google" button', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <SignupPage />
        </MemoryRouter>
      </AuthProvider>
    )

    expect(screen.getByPlaceholderText('Preferred name')).toBeDefined()
    expect(screen.getByPlaceholderText('you@example.com')).toBeDefined()
    expect(screen.getByPlaceholderText('••••••••')).toBeDefined()
    expect(screen.getByRole('button', { name: /create account/i })).toBeDefined()
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeDefined()
    expect(screen.getByText(/continue as guest/i)).toBeDefined()
  })

  it('SignupPage triggers Google sign-in and navigates to dashboard on success', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/signup']}>
          <Routes>
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/dashboard" element={<div data-testid="dashboard-view">Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    const googleBtn = screen.getByRole('button', { name: /continue with google/i })
    fireEvent.click(googleBtn)

    await waitFor(() => {
      expect(screen.getByTestId('dashboard-view')).toBeDefined()
    })
  })

  it('handles Google sign-in popup errors gracefully with user-friendly messages', async () => {
    const errorCodes = [
      { code: 'auth/popup-closed-by-user', expected: 'Sign-in popup was closed before completing. Please try again.' },
      { code: 'auth/popup-blocked', expected: 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.' },
      { code: 'auth/cancelled-popup-request', expected: 'Only one sign-in window can be open at a time.' },
      { code: 'auth/account-exists-with-different-credential', expected: 'An account already exists with this email using a different sign-in method.' },
      { code: 'auth/unauthorized-domain', expected: 'This domain is not authorized for Google sign-in. Please contact support.' },
    ]

    for (const { code, expected } of errorCodes) {
      vi.mocked(signInWithPopup).mockRejectedValueOnce({ code, message: 'Internal error' })

      const { unmount } = render(
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      )

      const googleBtn = screen.getByRole('button', { name: /continue with google/i })
      fireEvent.click(googleBtn)

      await waitFor(() => {
        expect(screen.getByText(expected)).toBeDefined()
      })

      unmount()
    }
  })

  it('normalizeFirebaseUser provides complete backward-compatible schema', () => {
    const raw = {
      uid: 'user-xyz',
      email: 'test@domain.com',
      displayName: 'Test User',
      photoURL: 'https://example.com/avatar.png',
    }
    const normalized = normalizeFirebaseUser(raw)
    expect(normalized.id).toBe('user-xyz')
    expect(normalized.uid).toBe('user-xyz')
    expect(normalized.email).toBe('test@domain.com')
    expect(normalized.displayName).toBe('Test User')
    expect(normalized.user_metadata.display_name).toBe('Test User')
    expect(normalized.photoURL).toBe('https://example.com/avatar.png')

    // Null safety
    expect(normalizeFirebaseUser(null)).toBeNull()
  })

  it('formatAuthError maps Firebase error codes to user-friendly messages', () => {
    expect(formatAuthError({ code: 'auth/wrong-password' }).message).toBe('Incorrect password. Please try again.')
    expect(formatAuthError({ code: 'auth/invalid-credential' }).message).toBe('Invalid email or password. Please try again.')
    expect(formatAuthError({ code: 'auth/email-already-in-use' }).message).toBe('An account already exists with this email address.')
    expect(formatAuthError({ code: 'auth/weak-password' }).message).toBe('Password is too weak. Please use at least 6 characters.')
    expect(formatAuthError({ code: 'auth/too-many-requests' }).message).toBe('Too many requests sent. Please wait a moment before trying again.')
    expect(formatAuthError({ code: 'auth/popup-closed-by-user' }).message).toBe('Sign-in popup was closed before completing. Please try again.')
    expect(formatAuthError({ code: 'auth/popup-blocked' }).message).toBe('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.')
    expect(formatAuthError({ code: 'auth/cancelled-popup-request' }).message).toBe('Only one sign-in window can be open at a time.')
    expect(formatAuthError({ code: 'auth/account-exists-with-different-credential' }).message).toBe('An account already exists with this email using a different sign-in method.')
    expect(formatAuthError({ code: 'auth/unauthorized-domain' }).message).toBe('This domain is not authorized for Google sign-in. Please contact support.')
    expect(formatAuthError({ code: 'unknown/code', message: 'Custom error' }).message).toBe('Custom error')
  })

  it('DashboardPage and ProfilePage render without error for authenticated users', async () => {
    const authUser = {
      id: 'auth-user-123',
      uid: 'auth-user-123',
      email: 'user@example.com',
      displayName: 'Jane User',
      user_metadata: { display_name: 'Jane User' },
    }

    const { unmount: unmountDash } = render(
      <AuthContext.Provider value={{ user: authUser, session: { access_token: 'token' }, isGuest: false, signOut: vi.fn() }}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    expect(screen.getByText(/welcome back, jane user/i)).toBeDefined()
    expect(screen.getByText(/signed in as/i)).toBeDefined()
    expect(screen.getByText('user@example.com')).toBeDefined()
    unmountDash()

    const { unmount: unmountProfile } = render(
      <AuthContext.Provider value={{ user: authUser, session: { access_token: 'token' }, isGuest: false, signOut: vi.fn() }}>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    await waitFor(() => {
      expect(screen.getByDisplayValue('user@example.com')).toBeDefined()
    })
    unmountProfile()
  })

  it('resetPassword validates email and handles success and errors gracefully', async () => {
    let resetFn
    function Extractor() {
      const auth = useAuth()
      resetFn = auth.resetPassword
      return null
    }
    render(
      <AuthProvider>
        <Extractor />
      </AuthProvider>
    )

    // Missing / empty email
    const emptyRes = await resetFn('')
    expect(emptyRes.error).toBeDefined()
    expect(emptyRes.error.message).toContain('Please enter your email address')

    // Invalid format
    const invalidRes = await resetFn('invalid-email')
    expect(invalidRes.error).toBeDefined()
    expect(invalidRes.error.message).toContain('Please enter a valid email address')

    // Valid email success
    const successRes = await resetFn('alex@example.com')
    expect(successRes.error).toBeNull()
    expect(successRes.data).toBe(true)
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(expect.anything(), 'alex@example.com')

    // Privacy-conscious user-not-found handling
    const notFoundRes = await resetFn('notfound@example.com')
    expect(notFoundRes.error).toBeNull()
    expect(notFoundRes.data).toBe(true)

    // Other errors (e.g. rate limit)
    const errRes = await resetFn('error@example.com')
    expect(errRes.error).toBeDefined()
    expect(errRes.error.message).toContain('Too many requests sent')
  })

  it('LoginPage renders "Forgot password?" button in email mode and executes reset flow', async () => {
    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )

    // Button should be visible
    const forgotBtn = screen.getByRole('button', { name: /forgot password\?/i })
    expect(forgotBtn).toBeDefined()

    // Clicking with empty email triggers error
    fireEvent.click(forgotBtn)
    await waitFor(() => {
      expect(screen.getByText(/please enter your email address above/i)).toBeDefined()
    })

    // Entering invalid email triggers validation error
    const emailInput = screen.getByPlaceholderText('you@example.com')
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } })
    fireEvent.click(forgotBtn)
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeDefined()
    })

    // Entering valid email and clicking forgot password sends reset instructions
    fireEvent.change(emailInput, { target: { value: 'alex@example.com' } })
    fireEvent.click(forgotBtn)

    await waitFor(() => {
      expect(
        screen.getByText(/if an account exists for this email, password reset instructions will be sent/i)
      ).toBeDefined()
    })

    unmount()
  })
})
