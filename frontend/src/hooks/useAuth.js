import { useContext } from 'react'
import { AuthContext } from '../context/authContextBase'

export function useAuth() {
  return useContext(AuthContext)
}
