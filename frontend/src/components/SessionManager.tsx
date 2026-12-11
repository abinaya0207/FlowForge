import { useEffect } from 'react'
import { useAuthStore, isSessionActive, type AuthUser } from '../store/authStore'
import api from '../lib/api'

export default function SessionManager() {
  const accessToken = useAuthStore((state) => state.accessToken)
  const expiresAt = useAuthStore((state) => state.expiresAt)

  useEffect(() => {
    if (!accessToken) return

    const token = accessToken
    const controller = new AbortController()
    const expire = () => useAuthStore.getState().expireSession(token)

    function checkSession() {
      if (!isSessionActive(useAuthStore.getState())) expire()
    }

    checkSession()
    if (useAuthStore.getState().accessToken !== token || !expiresAt) return

    // The interceptor handles authorization failures. An offline server leaves the
    // local session available until its deadline.
    void api.get<AuthUser>('/api/auth/me', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && useAuthStore.getState().accessToken === token) {
        useAuthStore.setState({ user: data })
      }
    }).catch(() => {})

    const timeout = window.setTimeout(checkSession, Math.min(expiresAt - Date.now(), 2_147_483_647))
    window.addEventListener('focus', checkSession)
    document.addEventListener('visibilitychange', checkSession)

    return () => {
      controller.abort()
      window.clearTimeout(timeout)
      window.removeEventListener('focus', checkSession)
      document.removeEventListener('visibilitychange', checkSession)
    }
  }, [accessToken, expiresAt])

  return null
}
