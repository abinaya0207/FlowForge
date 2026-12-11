import { lazy, Suspense } from 'react'
import { PageMessage } from '../features/workspace/WorkspacePage'
import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import AppLayout from '../layouts/AppLayout'

import Projects from './Projects'
import Calendar from './Calendar'
import Teams from './Teams'
import Notifications from './Notifications'
import Settings from './Settings'
import Help from './Help'
import Search from './Search'

const Dashboard = lazy(() => import('./Dashboard'))
const Tasks = lazy(() => import('./Tasks'))
const Analytics = lazy(() => import('./Analytics'))

function DashboardPage() {
  return (
    <Suspense fallback={<PageMessage>Loading page...</PageMessage>}>
    <Routes>

      <Route element={<AppLayout />}>

        <Route index element={<Navigate to="/dashboard" replace />} />

        <Route path="dashboard" element={<Dashboard />} />

        <Route path="projects" element={<Projects />} />

        <Route path="tasks" element={<Tasks />} />

        <Route path="calendar" element={<Calendar />} />

        <Route path="teams" element={<Teams />} />

        <Route path="analytics" element={<Analytics />} />

        <Route
          path="notifications"
          element={<Notifications />}
        />

        <Route path="settings" element={<Settings />} />

        <Route path="help" element={<Help />} />
        <Route path="search" element={<Search />} />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Route>

    </Routes>
    </Suspense>
  )
}

export default DashboardPage