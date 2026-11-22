import { createContext } from 'react'

export const AuthContext = createContext({
  user: null,
  session: null,
  loading: false,
  isConfigured: false,
  signUp: async () => {},
  signIn: async () => {},
  signInWithGoogle: async () => {},
  resetPassword: async () => ({ data: null, error: null }),
  signOut: async () => {},
})
