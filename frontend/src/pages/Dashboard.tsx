import {
  FolderKanban,
  ListTodo,
  CircleCheck,
  Users,
  ArrowUpRight,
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

const stats = [
  {
    title: 'Total Projects',
    value: '12',
    change: '+2 this month',
    icon: FolderKanban,
    color: 'bg-indigo-100 text-indigo-600',
  },
  {
    title: 'Active Tasks',
    value: '48',
    change: '+8 this week',
    icon: ListTodo,
    color: 'bg-blue-100 text-blue-600',
  },
  {
    title: 'Completed Tasks',
    value: '86',
    change: '+12 this week',
    icon: CircleCheck,
    color: 'bg-emerald-100 text-emerald-600',
  },
  {
    title: 'Team Members',
    value: '16',
    change: '+3 this month',
    icon: Users,
    color: 'bg-amber-100 text-amber-600',
  },
]

const activityData = [
  { day: 'Mon', completed: 12, created: 18 },
  { day: 'Tue', completed: 18, created: 24 },
  { day: 'Wed', completed: 15, created: 20 },
  { day: 'Thu', completed: 28, created: 32 },
  { day: 'Fri', completed: 24, created: 29 },
  { day: 'Sat', completed: 35, created: 38 },
  { day: 'Sun', completed: 42, created: 45 },
]

const taskData = [
  { name: 'Completed', value: 86, color: '#10b981' },
  { name: 'In Progress', value: 30, color: '#6366f1' },
  { name: 'To Do', value: 18, color: '#f59e0b' },
]

const projects = [
  {
    name: 'Website Redesign',
    category: 'Design & Development',
    progress: 75,
    color: 'bg-indigo-500',
    status: 'On Track',
  },
  {
    name: 'Mobile Application',
    category: 'Product Development',
    progress: 48,
    color: 'bg-blue-500',
    status: 'In Progress',
  },
  {
    name: 'API Integration',
    category: 'Backend Engineering',
    progress: 90,
    color: 'bg-emerald-500',
    status: 'On Track',
  },
  {
    name: 'Customer Portal',
    category: 'Full Stack Development',
    progress: 32,
    color: 'bg-amber-500',
    status: 'In Progress',
  },
]

function Dashboard() {
  return (
    <div className="space-y-7">

      {/* Dashboard Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Here's what's happening with your projects today.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
            <CalendarDays size={17} />
            Last 7 days
          </div>

          <button
            type="button"
            disabled
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-70"
          >
            <Plus size={18} />
            New Project
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-slate-400"
                />
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {stat.value}
              </h2>

              <p className="mt-3 text-xs font-medium text-emerald-600">
                {stat.change}
              </p>
            </div>
          )
        })}
      </div>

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
                  dataKey="created"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fill="url(#created)"
                />

                <Area
                  type="monotone"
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
                134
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

        <div className="mt-6 divide-y divide-slate-100">
          {projects.map((project) => (
            <div
              key={project.name}
              className="grid grid-cols-1 items-center gap-4 py-5 md:grid-cols-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {project.name}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {project.category}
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
                    className={`h-full rounded-full ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              <div className="md:text-right">
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    project.status === 'On Track'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {project.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        FlowForge — Enterprise Project Management
      </p>

    </div>
  )
}

export default Dashboard