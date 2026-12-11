import { useAuthStore, type AuthResponse } from '../../../store/authStore'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mail,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'
import axios from 'axios'
import api from '../../../lib/api'
import AuthLayout from '../components/AuthLayout'
import PasswordInput from '../components/PasswordInput'

export default function LoginPage() {
  const navigate = useNavigate()
  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  const setAuth = useAuthStore((state) => state.setAuth)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [fieldErrors, setFieldErrors] = useState<{
    email?: string
    password?: string
  }>({})

  const validateForm = () => {
    const errors: {
      email?: string
      password?: string
    } = {}

    if (!email.trim()) {
      errors.email = 'Email address is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address'
    }

    if (!password) {
      errors.password = 'Password is required'
    }

    setFieldErrors(errors)

    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')

    if (!validateForm()) return

    setLoading(true)

    try {
      const response = await api.post<AuthResponse>(
        '/api/auth/login',
        {
          email: email.trim(),
          password,
        }
      )

      if (!response.data.accessToken || !response.data.user ||
          !Number.isFinite(response.data.expiresIn) || response.data.expiresIn <= 0) {
        throw new Error('Invalid authentication response')
      }

      setAuth(response.data)
      setPassword('')
      navigate('/dashboard', { replace: true })

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError('Invalid email address or password.')
        } else if (err.response?.status === 403) {
          setError('Access denied. Please check your account.')
        } else if (err.response?.status === 429) {
          setError('Too many attempts. Please try again later.')
        } else if (!err.response) {
          setError(
            'Unable to connect to the server. Please try again.'
          )
        } else {
          setError('Something went wrong. Please try again.')
        }
      } else {
        setError('An unexpected error occurred.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>

      {/* Heading */}
      <div className="mb-8">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          <ShieldCheck size={15} />
          Secure workspace access
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Welcome back
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Sign in to your FlowForge account and
          continue managing your workspace.
        </p>
      </div>

      {sessionExpired && !error && (
        <div role="status" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your session has expired. Please sign in again.
        </div>
      )}

      {/* Authentication error */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Login form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5"
      >

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Email address
          </label>

          <div className="relative">
            <Mail
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              disabled={loading}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? 'email-error' : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value)
                setFieldErrors((previous) => ({
                  ...previous,
                  email: undefined,
                }))
              }}
              className={`
                h-12 w-full rounded-lg border bg-white
                pl-11 pr-4 text-sm text-slate-900
                outline-none transition-all
                placeholder:text-slate-400
                focus:ring-4 focus:ring-indigo-500/10
                disabled:bg-slate-100
                ${
                  fieldErrors.email
                    ? 'border-red-500'
                    : 'border-slate-300 focus:border-indigo-500'
                }
              `}
            />
          </div>

          {fieldErrors.email && (
            <p
              id="email-error"
              className="mt-1.5 text-xs text-red-600"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <PasswordInput
          id="login-password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          disabled={loading}
          error={fieldErrors.password}
          onChange={(event) => {
            setPassword(event.target.value)
            setFieldErrors((previous) => ({
              ...previous,
              password: undefined,
            }))
          }}
        />

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight size={18} />
            </>
          )}
        </button>

      </form>

      {/* Registration link */}
      <p className="mt-8 text-center text-sm text-slate-500">
        Don't have an account?{' '}
        <a
          href="/register"
          className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          Create an account
        </a>
      </p>

      {/* Footer */}
      <div className="mt-10 border-t border-slate-200 pt-6">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={15} />
          Password-protected workspace access
        </div>
      </div>

    </AuthLayout>
  )
}