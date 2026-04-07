import { create } from 'zustand'
import { User } from '../types'

interface AuthStore {
  token: string | null
  user: User | null
  login: (token: string, user: User) => void
  logout: () => void
  setUser: (user: User) => void
}

export const useAuthStore = create<AuthStore>((set) => {
  // Initialize from localStorage
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null

  return {
    token,
    user,
    login: (token: string, user: User) => {
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      set({ token, user })
    },
    logout: () => {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      set({ token: null, user: null })
    },
    setUser: (user: User) => {
      localStorage.setItem('user', JSON.stringify(user))
      set({ user })
    },
  }
})
