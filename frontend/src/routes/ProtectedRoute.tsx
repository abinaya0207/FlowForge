import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isSessionActive, useAuthStore } from '../store/authStore'
import WorkspaceProvider from '../features/workspace/WorkspaceProvider'

export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore(isSessionActive)
  const userId = useAuthStore(state => state.user?.id)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <WorkspaceProvider key={userId}><Outlet /></WorkspaceProvider>
}
