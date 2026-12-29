import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AUTH_STORAGE_KEY, clearTokens } from '@/shared/api/api-client'
import { queryClient } from '@/shared/api/query-client'

export interface AuthUser {
  id: string
  firstName: string
  fullName: string
  initials: string
  email: string
}

interface AuthState {
  user: AuthUser | null
  setUser: (user: AuthUser) => void
  logout: () => void
}

/** Who is signed in. There is a session when `user` isn't null. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => {
        clearTokens()
        queryClient.clear()
        set({ user: null })
      },
    }),
    { name: AUTH_STORAGE_KEY, partialize: ({ user }) => ({ user }) },
  ),
)
