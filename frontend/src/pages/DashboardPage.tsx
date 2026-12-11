import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import AppLayout from '../layouts/AppLayout'

import Dashboard from './Dashboard'
import Projects from './Projects'
import Tasks from './Tasks'
import Calendar from './Calendar'
import Teams from './Teams'
import Analytics from './Analytics'
import Notifications from './Notifications'
import Settings from './Settings'
import Help from './Help'

function DashboardPage() {
  return (
    <Routes>

      <Route element={<AppLayout />}>

        <Route index element={<Dashboard />} />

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

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Route>

    </Routes>
  )
}

export default DashboardPage