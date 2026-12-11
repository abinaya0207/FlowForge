import axios from 'axios'
import { isSessionActive, useAuthStore } from '../store/authStore'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:8080',

  timeout: 15000,

  headers: {
    Accept: 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const isPublicAuthRequest =
      config.url === '/api/auth/login' ||
      config.url === '/api/auth/register'

    if (isPublicAuthRequest) {
      config.headers.delete('Authorization')
      return config
    }

    const session = useAuthStore.getState()
    const { accessToken, expireSession } = session

    if (accessToken) {
      if (!isSessionActive(session)) {
        expireSession(accessToken)

        return Promise.reject(
          new Error('Your session has expired.')
        )
      }

      config.headers.Authorization =
        `Bearer ${accessToken}`
    }

    return config
  },

  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      const { accessToken, expireSession } =
        useAuthStore.getState()

      const requestToken =
        error.config?.headers?.Authorization

      if (
        accessToken &&
        requestToken === `Bearer ${accessToken}`
      ) {
        expireSession(accessToken)
      }
    }

    return Promise.reject(error)
  }
)

export default api