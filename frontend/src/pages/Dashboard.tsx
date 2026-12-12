import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import WelcomeWorkspace from '../features/workspace/WelcomeWorkspace'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../features/workspace/workspaceContext'
import { useActivity, useSummary } from '../features/workspace/insights'
import { WorkspacePage, PageMessage } from '../features/workspace/WorkspacePage'
import { formatStatus, workspacePath } from '../features/workspace/projectApi'
import {
  FolderKanban,
  ListTodo,
  CircleCheck,
  Users,
  Plus,
  CalendarDays,
} from 'lucide-react'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

function WorkspaceDashboard({ id, canManage }: { id: string; canManage: boolean }) {
  const summary = useSummary(id, 7)
  const activity = useActivity(id)
  const [{ start, end }] = useState(() => {
    const today = new Date()
    return { start: today.toISOString().slice(0, 10), end: new Date(today.getTime() + 30 * 86_400_000).toISOString().slice(0, 10) }
  })
  const deadlines = useQuery({
    queryKey: ['calendar', id, 'upcoming', start],
    queryFn: async ({ signal }) => (await api.get<{ id: string; title: string; deadline: string; kind: string; projectId: string }[]>(
      workspacePath(id) + '/calendar', { params: { from: start, to: end }, signal }
    )).data,
  })
  if (summary.isPending) return <div role="status" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
    <span className="sr-only">Loading dashboard</span>
    {[0, 1, 2, 3].map(slot => <div key={slot} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 motion-reduce:animate-none" />)}
  </div>
  if (summary.isError) return <PageMessage error>Unable to load dashboard data.</PageMessage>

  const { totals, daily, distribution } = summary.data
  const stats = [
    { title: 'Total Projects', value: totals.projects, icon: FolderKanban, color: 'bg-indigo-100 text-indigo-600' },
    { title: 'Active Tasks', value: totals.activeTasks, icon: ListTodo, color: 'bg-blue-100 text-blue-600' },
    { title: 'Completed Tasks', value: totals.completedTasks, icon: CircleCheck, color: 'bg-emerald-100 text-emerald-600' },
    { title: 'Team Members', value: totals.members, icon: Users, color: 'bg-amber-100 text-amber-600' },
  ]
  const activityData = daily.map(day => ({ ...day, day: day.day.slice(5) }))
  const colors: Record<string, string> = { DONE: '#10b981', IN_PROGRESS: '#6366f1', TODO: '#f59e0b', REVIEW: '#0ea5e9' }
  const taskData = distribution.map(task => ({ name: formatStatus(task.state), value: task.count, color: colors[task.state] }))
  const projects = summary.data.projects.map(project => ({
    ...project, progress: project.total ? Math.round(project.completed / project.total * 100) : 0,
  }))

  return (
    <div className="space-y-7">

      <div className="ff-hero flex flex-wrap items-end justify-between gap-5">
        <div><h2 className="text-2xl font-semibold tracking-tight">Workspace overview</h2>
          <p className="mt-2 text-sm text-indigo-100">Follow delivery, deadlines, and your team’s latest activity.</p></div>
        <div className="flex flex-wrap gap-2">
        <span className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
          <CalendarDays size={17} /> Last 7 days
        </span>
        {canManage && <Link to="/projects?new=1" className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white">
          <Plus size={18} /> New Project
        </Link>}
      </div>

      </div>
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="ff-card ff-interactive-card rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {stat.value}
              </h2>
            </div>
          )
        })}
      </div>

      <section className="ff-card rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-semibold">Upcoming deadlines</h2>
          <p className="text-sm text-slate-600">Next 30 days</p></div>
          <Link className="text-sm font-semibold text-indigo-700" to="/calendar">Open calendar</Link></div>
        {deadlines.isPending && <div className="ff-skeleton mt-4 h-14" aria-label="Loading deadlines" role="status" />}
        {deadlines.isError && <PageMessage error>We could not load upcoming deadlines.</PageMessage>}
        {deadlines.data?.length === 0 && <p className="mt-3 text-sm text-slate-600">No upcoming deadlines in this workspace.</p>}
        <ul className="mt-3 divide-y divide-slate-200">{deadlines.data?.slice(0, 5).map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
          <Link className="font-medium text-indigo-700" to={item.kind === 'TASK' ? '/tasks?project=' + item.projectId + '&task=' + item.id : '/projects?q=' + encodeURIComponent(item.title)}>{item.title}</Link>
          <time className="text-slate-600" dateTime={item.deadline}>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(item.deadline))}</time>
        </li>)}</ul>
      </section>
      {/* Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Project Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">
            Project Activity
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Task activity over the last seven days
          </p>

          <div className="mt-5 flex gap-5 text-xs text-slate-500">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-indigo-500" />
              Created
            </span>

            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              Completed
            </span>
          </div>

          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id="created" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>

                  <linearGradient id="completed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  isAnimationActive={false}
                  dataKey="created"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fill="url(#created)"
                />

                <Area
                  type="monotone"
                  isAnimationActive={false}
                  dataKey="completed"
                  stroke="#10b981"
                  strokeWidth={3}
                  fill="url(#completed)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Task Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Task Distribution
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Overview of task status
          </p>

          <div className="relative mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskData}
                  isAnimationActive={false}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={88}
                  paddingAngle={5}
                  stroke="none"
                >
                  {taskData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-slate-900">
                {totals.activeTasks + totals.completedTasks}
              </span>

              <span className="text-xs text-slate-500">
                Total Tasks
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {taskData.map((task) => (
              <div
                key={task.name}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: task.color }}
                  />

                  <span className="text-slate-600">
                    {task.name}
                  </span>
                </div>

                <span className="font-semibold text-slate-900">
                  {task.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Project Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Project Progress
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Track your ongoing project milestones
        </p>

        {!projects.length && <PageMessage>No active projects yet.</PageMessage>}
        <div className="mt-6 divide-y divide-slate-100">
          {projects.map((project) => (
            <div
              key={project.id}
              className="grid grid-cols-1 items-center gap-4 py-5 md:grid-cols-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {project.name}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {project.completed} / {project.total} tasks completed
                </p>
              </div>

              <div>
                <div className="mb-2 flex justify-between text-xs">
                  <span className="text-slate-500">
                    Progress
                  </span>

                  <span className="font-semibold text-slate-700">
                    {project.progress}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full bg-indigo-500`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              <div className="md:text-right">
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    project.status === 'COMPLETED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {formatStatus(project.status)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-bold">Recent activity</h2>
        {activity.isPending && <PageMessage>Loading activity...</PageMessage>}
        {activity.isError && <PageMessage error>Unable to load activity.</PageMessage>}
        {activity.data?.length === 0 && <PageMessage>No task activity yet.</PageMessage>}
        {activity.data?.slice(0, 8).map(event => <p key={event.id} className="border-b border-slate-100 py-2 text-sm">
          {event.actor} / {formatStatus(event.action)} / {event.subject}
        </p>)}
      </section>
    </div>
  )
}

export default function Dashboard() {
  const { workspace } = useWorkspace()
  return <WorkspacePage title="Dashboard" empty={<WelcomeWorkspace />}>
    {workspace && <WorkspaceDashboard id={workspace.id} canManage={workspace.role !== 'MEMBER'} />}
  </WorkspacePage>
}
