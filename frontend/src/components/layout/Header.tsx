import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  Bell,
  Moon,
  ChevronDown,
  ChevronRight,
  User,
  Settings,
  LogOut,
  Menu,
} from 'lucide-react'

import { useAuthStore } from '../../store/authStore'
import { useThemeStore } from '../../store/themeStore'
import { useWorkspace } from '../../features/workspace/workspaceContext'
import { useActivity } from '../../features/workspace/insights'
import api from '../../lib/api'
import { toast } from 'sonner'

function Header({ navOpen, onToggleNav }: { navOpen: boolean; onToggleNav: () => void }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const pageName = pathname.replace(/^\//, '') || 'dashboard'
  const { theme, setTheme } = useThemeStore()
  const { workspace } = useWorkspace()
  const unread = useActivity(workspace?.id ?? '', true).data?.some(event => !event.read)
  const searchRef = useRef<HTMLInputElement>(null)
  const [signingOut, setSigningOut] = useState(false)

  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const [profileOpen, setProfileOpen] = useState(false)

  const profileRef = useRef<HTMLDivElement>(null)

  const fullName = user?.fullName || 'User'

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join('')
    .toUpperCase()

  const role = user?.role
    ? user.role
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Member'

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if (event.key === 'Escape') {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  async function handleLogout() {
    setSigningOut(true)
    try {
      await api.post('/api/auth/logout', null, { timeout: 3000 })
    } catch {
      toast.error('Signed out locally. The server session could not be revoked.')
    } finally {
      logout()
      navigate('/login', { replace: true })
    }
  }

  function handleSettings() {
    setProfileOpen(false)
    navigate('/settings')
  }

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:gap-4 sm:px-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <button type="button" className="p-2 md:hidden" aria-label="Toggle navigation" aria-expanded={navOpen}
          aria-controls="workspace-navigation" onClick={onToggleNav}><Menu size={20} /></button>

        <span className="hidden text-slate-500 lg:inline">
          Workspace
        </span>

        <ChevronRight
          size={15}
          className="hidden text-slate-400 lg:block"
        />

        <span className="hidden font-semibold capitalize text-slate-900 sm:inline">{pageName}</span>

      </div>

      {/* Header Actions */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">

        {/* Search */}
        <form className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 sm:px-4" onSubmit={event => {
          event.preventDefault()
          const q = String(new FormData(event.currentTarget).get('q')).trim()
          if (q) navigate('/search?q=' + encodeURIComponent(q))
        }}>

          <Search size={18} className="text-slate-400" />

          <input
            type="search"
            name="q"
            ref={searchRef}
            maxLength={120}
            aria-label="Search all workspaces"
            placeholder="Search anything..."
            className="w-20 min-w-0 bg-transparent text-sm text-slate-700 focus-visible:outline-indigo-500 sm:w-40"
          />

          <kbd className="hidden rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-500 lg:block">
            Ctrl K
          </kbd>

        </form>

        {/* Theme */}
        <button
          type="button"
          aria-label="Toggle theme"
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
        >
          <Moon size={20} />
        </button>

        {/* Notifications */}
        <button
          type="button"
          aria-label={unread ? 'Notifications, unread items' : 'Notifications'}
          onClick={() => navigate('/notifications')}
          className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
        >

          <Bell size={21} />

          {unread && <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full border border-white bg-red-500" />}

        </button>

        <div className="h-9 w-px bg-slate-200" />

        {/* Dynamic User Profile */}
        <div ref={profileRef} className="relative">

          <button
            type="button"
            aria-label="Open user profile"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 rounded-lg p-1 transition hover:bg-slate-50"
          >

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600">
              {initials}
            </div>

            <div className="hidden text-left lg:block">

              <p className="max-w-40 truncate text-sm font-semibold text-slate-900">
                {fullName}
              </p>

              <p className="text-xs text-slate-500">
                {role}
              </p>

            </div>

            <ChevronDown
              size={16}
              className={`text-slate-400 transition-transform ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />

          </button>

          {/* Profile Dropdown */}
          {profileOpen && (

            <div className="absolute right-0 top-full z-50 mt-3 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

              {/* Account Information */}
              <div className="border-b border-slate-100 p-4">

                <div className="flex items-center gap-3">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600">
                    {initials}
                  </div>

                  <div className="min-w-0">

                    <p className="truncate text-sm font-semibold text-slate-900">
                      {fullName}
                    </p>

                    <p className="truncate text-xs text-slate-500">
                      {user?.email}
                    </p>

                    <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-600">
                      {role}
                    </span>

                  </div>

                </div>

              </div>

              {/* Account Actions */}
              <div className="space-y-1 p-2">

                <button
                  type="button"
                  onClick={handleSettings}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <User size={17} />
                  My Profile
                </button>

                <button
                  type="button"
                  onClick={handleSettings}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <Settings size={17} />
                  Account Settings
                </button>

              </div>

              {/* Logout */}
              <div className="border-t border-slate-100 p-2">

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={17} />
                  Sign out
                </button>

              </div>

            </div>

          )}

        </div>

      </div>

    </header>
  )
}

export default Header