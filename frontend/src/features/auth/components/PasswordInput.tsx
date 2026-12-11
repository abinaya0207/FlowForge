import { useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'

interface PasswordInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export default function PasswordInput({
  label = 'Password',
  error,
  id = 'password',
  className = '',
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="w-full">

      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <div className="relative">

        <LockKeyhole
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          {...props}
          id={id}
          type={showPassword ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`
            h-12 w-full rounded-lg border bg-white
            pl-11 pr-12 text-sm text-slate-900
            outline-none transition-all
            placeholder:text-slate-400
            focus:ring-4 focus:ring-indigo-500/10
            disabled:cursor-not-allowed
            disabled:bg-slate-100
            ${
              error
                ? 'border-red-500 focus:border-red-500'
                : 'border-slate-300 focus:border-indigo-500'
            }
            ${className}
          `}
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={
            showPassword ? 'Hide password' : 'Show password'
          }
          aria-pressed={showPassword}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          {showPassword ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>

      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-xs text-red-600"
        >
          {error}
        </p>
      )}

    </div>
  )
}