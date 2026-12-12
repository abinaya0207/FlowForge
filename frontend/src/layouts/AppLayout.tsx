import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import Header from '../components/layout/Header'
import RouteErrorBoundary from '../components/RouteErrorBoundary'
import WorkspaceEvents from '../features/workspace/WorkspaceEvents'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])
  return <div className="ff-app flex min-h-screen">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
    {menuOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/50 md:hidden" onClick={() => setMenuOpen(false)} />}
    <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
    <div className="flex min-w-0 flex-1 flex-col">
      <Header navOpen={menuOpen} onToggleNav={() => setMenuOpen(open => !open)} />
      <WorkspaceEvents />
      <main id="main-content" className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">
        <RouteErrorBoundary key={pathname}><Outlet /></RouteErrorBoundary>
      </main>
    </div>
  </div>
}
