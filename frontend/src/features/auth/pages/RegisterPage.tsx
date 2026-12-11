import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  UserRound,
  Mail,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react'
import axios from 'axios'
import api from '../../../lib/api'
import AuthLayout from '../components/AuthLayout'
import PasswordInput from '../components/PasswordInput'

interface FieldErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({})

  // Password strength requirements
  const requirements = [
    {
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      label: 'One uppercase letter',
      met: /[A-Z]/.test(password),
    },
    {
      label: 'One lowercase letter',
      met: /[a-z]/.test(password),
    },
    {
      label: 'One number',
      met: /[0-9]/.test(password),
    },
    {
      label: 'One special character',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ]

  const strength = requirements.filter(
    (requirement) => requirement.met
  ).length

  const strengthLabel =
    strength <= 2
      ? 'Weak'
      : strength <= 4
        ? 'Medium'
        : 'Strong'

  const strengthColor =
    strength <= 2
      ? 'bg-red-500'
      : strength <= 4
        ? 'bg-amber-500'
        : 'bg-emerald-500'

  const validateForm = () => {
    const errors: FieldErrors = {}

    if (!fullName.trim()) {
      errors.fullName = 'Full name is required'
    } else if (fullName.trim().length < 2) {
      errors.fullName = 'Enter at least 2 characters'
    } else if (fullName.trim().length > 100) {
      errors.fullName = 'Name must not exceed 100 characters'
    }

    if (!email.trim()) {
      errors.email = 'Email address is required'
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errors.email = 'Enter a valid email address'
    }

    if (!password) {
      errors.password = 'Password is required'
    } else if (strength !== 5) {
      errors.password = 'Meet all password requirements'
    } else if (
      new TextEncoder().encode(password).length > 72
    ) {
      errors.password = 'Password is too long'
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirm your password'
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }

    setFieldErrors(errors)

    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    setError('')
    setSuccess(false)

    if (!validateForm()) return

    setLoading(true)

    try {
      const response = await api.post(
        '/api/auth/register',
        {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }
      )

      if (!response.data.user) {
        throw new Error('Invalid registration response')
      }

      setSuccess(true)
      setPassword('')
      setConfirmPassword('')

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 409) {
          setError(
            'An account with this email already exists.'
          )
        } else if (err.response?.status === 400) {
          setError(
            'Please check your registration details.'
          )
        } else if (err.response?.status === 429) {
          setError(
            'Too many attempts. Please try again later.'
          )
        } else if (!err.response) {
          setError(
            'Unable to connect to the server.'
          )
        } else {
          setError(
            'Registration failed. Please try again.'
          )
        }
      } else {
        setError('An unexpected error occurred.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'h-12 w-full rounded-lg border bg-white pl-11 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100'

  return (
    <AuthLayout>

      {/* Heading */}
      <div className="mb-7">

        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          <ShieldCheck size={15} />
          Create your workspace account
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Get started
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Join FlowForge and bring your projects,
          tasks and team together.
        </p>

      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Registration success */}
      {success ? (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-7 text-center"
        >
          <CheckCircle2
            size={48}
            className="mx-auto mb-4 text-emerald-600"
          />

          <h2 className="text-xl font-bold text-slate-900">
            Account created successfully!
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Your FlowForge account is ready.
            Sign in to start using your workspace.
          </p>

          <a
            href="/login"
            className="mt-6 flex h-12 items-center justify-center gap-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Continue to sign in
            <ArrowRight size={18} />
          </a>
        </div>
      ) : (

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5"
        >

          {/* Full name */}
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Full name
            </label>

            <div className="relative">

              <UserRound
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={fullName}
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName
                    ? 'fullName-error'
                    : undefined
                }
                onChange={(event) => {
                  setFullName(event.target.value)

                  setFieldErrors((previous) => ({
                    ...previous,
                    fullName: undefined,
                  }))
                }}
                className={`${inputClass} ${
                  fieldErrors.fullName
                    ? 'border-red-500'
                    : 'border-slate-300 focus:border-indigo-500'
                }`}
              />

            </div>

            {fieldErrors.fullName && (
              <p
                id="fullName-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="register-email"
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
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email
                    ? 'register-email-error'
                    : undefined
                }
                onChange={(event) => {
                  setEmail(event.target.value)

                  setFieldErrors((previous) => ({
                    ...previous,
                    email: undefined,
                  }))
                }}
                className={`${inputClass} ${
                  fieldErrors.email
                    ? 'border-red-500'
                    : 'border-slate-300 focus:border-indigo-500'
                }`}
              />

            </div>

            {fieldErrors.email && (
              <p
                id="register-email-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <PasswordInput
            id="register-password"
            label="Password"
            placeholder="Create a strong password"
            autoComplete="new-password"
            value={password}
            disabled={loading}
            error={fieldErrors.password}
            onChange={(event) => {
              setPassword(event.target.value)

              setFieldErrors((previous) => ({
                ...previous,
                password: undefined,
                confirmPassword: undefined,
              }))
            }}
          />

          {/* Password strength indicator */}
          {password && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">

              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">
                  Password strength
                </span>

                <span className="font-semibold text-slate-700">
                  {strengthLabel}
                </span>
              </div>

              <div className="flex gap-1.5">
                {Array.from({ length: 5 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        index < strength
                          ? strengthColor
                          : 'bg-slate-200'
                      }`}
                    />
                  )
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {requirements.map((requirement) => (
                  <div
                    key={requirement.label}
                    className={`flex items-center gap-1.5 text-xs ${
                      requirement.met
                        ? 'text-emerald-600'
                        : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2
                      size={13}
                      className="shrink-0"
                    />

                    {requirement.label}
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* Confirm password */}
          <PasswordInput
            id="confirm-password"
            label="Confirm password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={confirmPassword}
            disabled={loading}
            error={fieldErrors.confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)

              setFieldErrors((previous) => ({
                ...previous,
                confirmPassword: undefined,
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
                Creating account...
              </>
            ) : (
              <>
                Create account
                <ArrowRight size={18} />
              </>
            )}
          </button>

        </form>
      )}

      {/* Login link */}
      <p className="mt-7 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <a
          href="/login"
          className="font-semibold text-indigo-600 hover:underline"
        >
          Sign in
        </a>
      </p>

      {/* Security footer */}
      <div className="mt-8 border-t border-slate-200 pt-5">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={15} />
          Password-protected workspace access
        </div>
      </div>

    </AuthLayout>
  )
}