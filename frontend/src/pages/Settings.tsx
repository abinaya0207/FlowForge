import { InitialAvatar } from '../components/ResourceVisuals'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import api from '../lib/api'
import { useAuthStore, type AuthUser } from '../store/authStore'
import { useThemeStore } from '../store/themeStore'
import { PageMessage, cardClass, fieldClass, primaryClass } from '../features/workspace/WorkspacePage'

export default function Settings() {
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const { theme, setTheme } = useThemeStore()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function profile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const session = useAuthStore.getState()
    const name = new FormData(event.currentTarget).get('fullName')
    setSaving(true)
    try {
      const response = await api.patch<AuthUser>('/api/account/profile', { fullName: name })
      if (useAuthStore.getState().accessToken === session.accessToken) useAuthStore.setState({ user: response.data })
      toast.success('Profile updated')
    } catch {
      setError('Unable to update your profile.')
    } finally { setSaving(false) }
  }

  async function password(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    const currentPassword = String(data.get('currentPassword'))
    const newPassword = String(data.get('newPassword'))
    if (newPassword !== data.get('confirmPassword')) {
      setError('The new passwords must match.')
      return
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError('The new password must be 72 UTF-8 bytes or fewer.')
      return
    }
    setSaving(true)
    try {
      await api.post('/api/account/password', { currentPassword, newPassword })
      useAuthStore.getState().logout()
      toast.success('Password changed. Sign in again.')
      navigate('/login', { replace: true })
    } catch {
      setError('The password change failed. Check the current password and choose a different new password.')
    } finally { setSaving(false) }
  }

  return <section className="space-y-4">
    <header className="ff-page-heading"><h1 className="text-3xl font-semibold tracking-tight">Settings</h1><p className="mt-1 text-sm text-slate-600">Manage your profile, password, and appearance.</p></header>
    {error && <PageMessage error>{error}</PageMessage>}
    <form className={cardClass + ' grid max-w-xl gap-3'} onSubmit={profile}>
      <div className="flex items-center gap-3"><InitialAvatar name={user?.fullName ?? 'User'} /><h2 className="font-semibold">Profile</h2></div>
      <label className="grid gap-1 text-sm">Full name<input className={fieldClass} name="fullName" defaultValue={user?.fullName} required minLength={2} maxLength={100} /></label>
      <p className="text-sm text-slate-600">{user?.email}</p>
      <button className={primaryClass + ' justify-self-start'} disabled={saving}>Save profile</button>
    </form>
    <form className={cardClass + ' grid max-w-xl gap-3'} onSubmit={password}>
      <h2 className="font-semibold">Change password</h2>
      <label className="grid gap-1 text-sm">Current password<input className={fieldClass} name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label className="grid gap-1 text-sm">New password<input className={fieldClass} name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
      <label className="grid gap-1 text-sm">Confirm password<input className={fieldClass} name="confirmPassword" type="password" autoComplete="new-password" required /></label>
      <button className={primaryClass + ' justify-self-start'} disabled={saving}>Update password</button>
    </form>
    <div className={cardClass + ' max-w-xl space-y-3'}>
      <h2 className="font-semibold">Appearance</h2>
      <label className="flex items-center gap-2 text-sm">Theme<select className={fieldClass} value={theme} onChange={event => setTheme(event.target.value === 'dark' ? 'dark' : 'light')}>
        <option value="light">Light</option><option value="dark">Dark</option>
      </select></label>
    </div>
  </section>
}
