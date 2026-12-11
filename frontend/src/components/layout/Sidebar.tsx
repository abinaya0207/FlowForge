import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  CalendarDays,
  Users,
  ChartNoAxesCombined,
  Bell,
  Settings,
  CircleHelp,
  Layers3,
  ChevronDown,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'

const navigation = [
  {
    name: 'Dashboard',
    icon: LayoutDashboard,
    path: '/',
  },
  {
    name: 'Projects',
    icon: FolderKanban,
    path: '/projects',
  },
  {
    name: 'My Tasks',
    icon: ListTodo,
    path: '/tasks',
  },
  {
    name: 'Calendar',
    icon: CalendarDays,
    path: '/calendar',
  },
  {
    name: 'Teams',
    icon: Users,
    path: '/teams',
  },
  {
    name: 'Analytics',
    icon: ChartNoAxesCombined,
    path: '/analytics',
  },
  {
    name: 'Notifications',
    icon: Bell,
    path: '/notifications',
  },
]

const secondaryNavigation = [
  {
    name: 'Settings',
    icon: Settings,
    path: '/settings',
  },
  {
    name: 'Help & Support',
    icon: CircleHelp,
    path: '/help',
  },
]

function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 text-white">

      {/* Brand */}

      <div className="flex items-center gap-3 px-6 py-7">

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600">
          <Layers3 size={25} />
        </div>

        <div>
          <h1 className="text-xl font-bold">
            FlowForge
          </h1>

          <p className="text-xs text-slate-400">
            Project Management
          </p>
        </div>

      </div>

      {/* Workspace */}

      <div className="mx-4 mb-7 rounded-xl border border-slate-700 bg-slate-800 p-3">

        <div className="flex items-center justify-between">

          <div>
            <p className="text-sm font-semibold">
              My Workspace
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Personal workspace
            </p>
          </div>

          <ChevronDown
            size={16}
            className="text-slate-400"
          />

        </div>

      </div>

      {/* Main Navigation */}

      <div className="px-4">

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        <nav className="space-y-1">

          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >

              <item.icon size={19} />

              <span>{item.name}</span>

            </NavLink>
          ))}

        </nav>

      </div>

      {/* Secondary Navigation */}

      <div className="mt-6 px-4">

        <div className="mb-4 border-t border-slate-800" />

        <nav className="space-y-1">

          {secondaryNavigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >

              <item.icon size={19} />

              <span>{item.name}</span>

            </NavLink>
          ))}

        </nav>

      </div>

      {/* Footer */}

      <div className="mt-auto px-6 py-5">

        <div className="border-t border-slate-800 pt-4">

          <p className="text-xs text-slate-500">
            FlowForge v1.0.0
          </p>

          <p className="mt-1 text-xs text-slate-600">
            Enterprise Workspace
          </p>

        </div>

      </div>

    </aside>
  )
}

export default Sidebar