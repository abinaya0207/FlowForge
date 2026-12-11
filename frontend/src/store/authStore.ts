import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export interface AuthUser {
  id: string | number
  fullName: string
  email: string
  role: string
  createdAt?: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  expiresAt?: number
  user: AuthUser
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  expiresAt: number | null
  sessionExpired: boolean
  setAuth: (response: AuthResponse) => void
  expireSession: (token: string) => void
  logout: () => void
}

const signedOut = { user: null, accessToken: null, expiresAt: null }

export function isSessionActive(session: Pick<AuthState, 'user' | 'accessToken' | 'expiresAt'>) {
  return Boolean(
    session.user && session.accessToken &&
    session.expiresAt && Date.now() < session.expiresAt
  )
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...signedOut,
      sessionExpired: false,

      setAuth: (response) => {
        const expiresAt = response.expiresAt ?? Date.now() + response.expiresIn * 1000
        if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
          throw new Error('Invalid authentication expiration')
        }
        set({
          user: response.user,
          accessToken: response.accessToken,
          expiresAt,
          sessionExpired: false,
        })
      },

      expireSession: (token) => {
        if (get().accessToken === token) {
          set({ ...signedOut, sessionExpired: true })
        }
      },

      logout: () => set({ ...signedOut, sessionExpired: false }),
    }),
    {
      name: 'flowforge-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ user, accessToken, expiresAt }) => ({ user, accessToken, expiresAt }),
    }
  )
)
