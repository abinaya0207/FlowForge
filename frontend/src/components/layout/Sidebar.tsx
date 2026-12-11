import {
  LayoutDashboard, FolderKanban, ListTodo, CalendarDays, Users,
  ChartNoAxesCombined, Bell, Settings, CircleHelp, Layers3,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useWorkspace } from '../../features/workspace/workspaceContext'

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { name: 'Projects', icon: FolderKanban, path: '/projects' },
  { name: 'Tasks', icon: ListTodo, path: '/tasks' },
  { name: 'Calendar', icon: CalendarDays, path: '/calendar' },
  { name: 'Teams', icon: Users, path: '/teams' },
  { name: 'Analytics', icon: ChartNoAxesCombined, path: '/analytics' },
  { name: 'Notifications', icon: Bell, path: '/notifications' },
]
const secondary = [
  { name: 'Settings', icon: Settings, path: '/settings' },
  { name: 'Help & Support', icon: CircleHelp, path: '/help' },
]

export default function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { workspace, data, setSelected } = useWorkspace()
  const links = (items: typeof navigation) => items.map(item => <NavLink key={item.path} to={item.path}
    onClick={onNavigate} className={({ isActive }) =>
      'flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ' +
      (isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/20' : 'text-slate-300 hover:bg-slate-800 hover:text-white')}>
    <item.icon size={19} aria-hidden="true" /><span>{item.name}</span>
  </NavLink>)
  return <aside id="workspace-navigation" className={(open ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden') +
    ' h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 text-white md:sticky md:top-0 md:flex'}>
    <div className="flex items-center gap-3 px-6 py-7">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600"><Layers3 size={25} aria-hidden="true" /></div>
      <div><p className="text-xl font-bold">FlowForge</p><p className="text-xs text-slate-400">Project Management</p></div>
    </div>
    {workspace && <label className="mx-4 mb-7 grid gap-1 rounded-xl border border-slate-700 bg-slate-800 p-3 text-xs">
      Workspace
      <select className="w-full bg-slate-800 text-sm font-semibold" value={workspace.id} onChange={event => setSelected(event.target.value)}>
        {data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>}
    <nav aria-label="Workspace navigation" className="space-y-1 px-4">{links(navigation)}</nav>
    <nav aria-label="Account and help" className="mx-4 mt-6 space-y-1 border-t border-slate-800 pt-3">{links(secondary)}</nav>
  </aside>
}
