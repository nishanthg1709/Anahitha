import { createContext } from 'react'

export const AuthContext = createContext({
  user: null,
  session: null,
  loading: false,
  isConfigured: false,
  signUp: async () => {},
  signIn: async () => {},
  signOut: async () => {},
})

