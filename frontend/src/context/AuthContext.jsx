import { useState, useEffect, useRef } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  updateProfile,
  onIdTokenChanged,
} from 'firebase/auth'
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase'
import { AuthContext } from './authContextBase'

/**
 * Normalizes a Firebase User object into the application's expected user schema.
 * Supports:
 * - user.id
 * - user.uid
 * - user.email
 * - user.displayName
 * - user.user_metadata.display_name
 */
export function normalizeFirebaseUser(fbUser, overrideDisplayName = null) {
  if (!fbUser) return null
  const effectiveDisplayName =
    overrideDisplayName ||
    fbUser.displayName ||
    (fbUser.email ? fbUser.email.split('@')[0] : '') ||
    'User'
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    email: fbUser.email || null,
    displayName: effectiveDisplayName,
    photoURL: fbUser.photoURL || null,
    user_metadata: {
      display_name: effectiveDisplayName,
    },
  }
}

/**
 * Translates Firebase Auth error codes into clean, actionable, safe error messages.
 * Prevents leaking stack traces or internal SDK messages to users.
 */
export function formatAuthError(error) {
  if (!error) return new Error('An unexpected error occurred. Please try again.')
  const code = error.code || ''
  switch (code) {
    case 'auth/invalid-email':
      return new Error('Please enter a valid email address.')
    case 'auth/user-disabled':
      return new Error('This account has been disabled. Please contact support.')
    case 'auth/user-not-found':
      return new Error('No account found with this email address.')
    case 'auth/wrong-password':
      return new Error('Incorrect password. Please try again.')
    case 'auth/invalid-credential':
      return new Error('Invalid email or password. Please try again.')
    case 'auth/email-already-in-use':
      return new Error('An account already exists with this email address.')
    case 'auth/weak-password':
      return new Error('Password is too weak. Please use at least 6 characters.')
    case 'auth/network-request-failed':
      return new Error('Network connection issue. Please check your internet connection.')
    case 'auth/too-many-requests':
      return new Error('Too many requests sent. Please wait a moment before trying again.')
    case 'auth/popup-closed-by-user':
      return new Error('Sign-in popup was closed before completing. Please try again.')
    case 'auth/popup-blocked':
      return new Error('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.')
    case 'auth/cancelled-popup-request':
      return new Error('Only one sign-in window can be open at a time.')
    case 'auth/account-exists-with-different-credential':
      return new Error('An account already exists with this email using a different sign-in method.')
    case 'auth/unauthorized-domain':
      return new Error('This domain is not authorized for Google sign-in. Please contact support.')
    default:
      return new Error(error.message || 'Authentication failed. Please try again.')
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    if (!isFirebaseConfigured || !auth) {
      setLoading(false)
      return
    }

    // onIdTokenChanged fires immediately with current user, on login, on logout, and whenever the ID token refreshes
    const unsubscribe = onIdTokenChanged(
      auth,
      async (fbUser) => {
        if (!isMountedRef.current) return

        if (fbUser) {
          try {
            const token = await fbUser.getIdToken()
            if (!isMountedRef.current) return
            const normalized = normalizeFirebaseUser(fbUser)
            setUser(normalized)
            setSession({
              access_token: token,
              user: normalized,
            })
          } catch {
            if (!isMountedRef.current) return
            setUser(null)
            setSession(null)
          } finally {
            if (isMountedRef.current) setLoading(false)
          }
        } else {
          setUser(null)
          setSession(null)
          setLoading(false)
        }
      },
      () => {
        if (isMountedRef.current) {
          setUser(null)
          setSession(null)
          setLoading(false)
        }
      }
    )

    return () => {
      isMountedRef.current = false
      unsubscribe()
    }
  }, [])

  const signUp = async ({ email, password, displayName }) => {
    if (!isFirebaseConfigured || !auth) {
      return {
        data: null,
        error: new Error('Authentication is currently unavailable: Firebase is not configured.'),
      }
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      if (displayName && displayName.trim()) {
        await updateProfile(userCredential.user, { displayName: displayName.trim() })
      }
      // Force refresh token to ensure updated display name claim
      const token = await userCredential.user.getIdToken(true)
      const normalized = normalizeFirebaseUser(userCredential.user, displayName?.trim())
      setUser(normalized)
      setSession({
        access_token: token,
        user: normalized,
      })
      return { data: { user: normalized }, error: null }
    } catch (err) {
      return { data: null, error: formatAuthError(err) }
    }
  }

  const signIn = async ({ email, password }) => {
    if (!isFirebaseConfigured || !auth) {
      return {
        data: null,
        error: new Error('Authentication is currently unavailable: Firebase is not configured.'),
      }
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const token = await userCredential.user.getIdToken()
      const normalized = normalizeFirebaseUser(userCredential.user)
      setUser(normalized)
      setSession({
        access_token: token,
        user: normalized,
      })
      return { data: { user: normalized }, error: null }
    } catch (err) {
      return { data: null, error: formatAuthError(err) }
    }
  }

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      return {
        data: null,
        error: new Error('Authentication is currently unavailable: Firebase is not configured.'),
      }
    }

    try {
      const userCredential = await signInWithPopup(auth, googleProvider)
      const token = await userCredential.user.getIdToken()
      const normalized = normalizeFirebaseUser(userCredential.user)
      setUser(normalized)
      setSession({
        access_token: token,
        user: normalized,
      })
      return { data: { user: normalized }, error: null }
    } catch (err) {
      return { data: null, error: formatAuthError(err) }
    }
  }

  const resetPassword = async (email) => {
    if (!isFirebaseConfigured || !auth) {
      return {
        data: null,
        error: new Error('Authentication is currently unavailable: Firebase is not configured.'),
      }
    }

    if (!email || typeof email !== 'string' || !email.trim()) {
      return {
        data: null,
        error: new Error('Please enter your email address to receive password reset instructions.'),
      }
    }

    const trimmedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return {
        data: null,
        error: new Error('Please enter a valid email address.'),
      }
    }

    try {
      await sendPasswordResetEmail(auth, trimmedEmail)
      return { data: true, error: null }
    } catch (err) {
      // Privacy-conscious: do not expose whether an email exists
      if (err.code === 'auth/user-not-found') {
        return { data: true, error: null }
      }
      return { data: null, error: formatAuthError(err) }
    }
  }

  const signOut = async () => {
    try {
      if (isFirebaseConfigured && auth) {
        await firebaseSignOut(auth)
      }
    } finally {
      setUser(null)
      setSession(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured: isFirebaseConfigured,
        isGuest: !user,
        signUp,
        signIn,
        signInWithGoogle,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
