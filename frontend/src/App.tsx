import SessionManager from './components/SessionManager'
import { lazy, Suspense, useEffect } from 'react'
import { useThemeStore } from './store/themeStore'
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'

import ProtectedRoute from './routes/ProtectedRoute'

const DashboardPage = lazy(
  () => import('./pages/DashboardPage')
)

const LoginPage = lazy(
  () => import('./features/auth/pages/LoginPage')
)

const RegisterPage = lazy(
  () => import('./features/auth/pages/RegisterPage')
)

function PageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">

      <LoaderCircle
        size={40}
        className="animate-spin text-indigo-600"
      />

      <p className="mt-4 text-sm font-medium text-slate-500">
        Loading FlowForge...
      </p>

    </div>
  )
}

function App() {
  const theme = useThemeStore(state => state.theme)
  useEffect(() => { document.documentElement.classList.toggle('theme-dark', theme === 'dark') }, [theme])
  return (
  <BrowserRouter>

  <SessionManager />

  <Suspense fallback={<PageLoader />}>

        <Routes>

          {/* Public Routes */}

          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />

          {/* Protected Routes */}

          <Route element={<ProtectedRoute />}>

            <Route
              path="/*"
              element={<DashboardPage />}
            />

          </Route>

        </Routes>

      </Suspense>

    </BrowserRouter>
  )
}

export default App