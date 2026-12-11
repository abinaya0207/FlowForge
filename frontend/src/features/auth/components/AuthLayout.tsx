import type { ReactNode } from 'react'
import {
  Layers3,
  CheckCircle2,
  ArrowUpRight,
  FolderKanban,
  Users,
  ChartNoAxesCombined,
} from 'lucide-react'

interface AuthLayoutProps {
  children: ReactNode
}

const features = [
  'Manage projects and tasks effortlessly',
  'Collaborate with your team in one workspace',
  'Track progress with powerful analytics',
  'Stay organized with real-time updates',
]

export default function AuthLayout({
  children,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">

      {/* Left branding panel */}
      <div className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">

        {/* Background decoration */}
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />

        {/* Brand */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <Layers3 size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              FlowForge
            </h1>

            <p className="text-xs text-slate-400">
              Project Management Platform
            </p>
          </div>
        </div>

        {/* Main content */}
        <div className="relative mx-auto w-full max-w-xl py-12">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm text-indigo-300">
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            Your productivity, reimagined
          </div>

          <h2 className="text-5xl font-bold leading-tight tracking-tight xl:text-6xl">
            Build better.
            <br />
            <span className="text-indigo-400">
              Together.
            </span>
          </h2>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-400">
            Bring your projects, people and workflows
            together in one powerful workspace.
          </p>

          {/* Platform features */}
          <div className="mt-8 space-y-4">
            {features.map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3"
              >
                <CheckCircle2
                  size={20}
                  className="shrink-0 text-indigo-400"
                />

                <span className="text-sm text-slate-300">
                  {feature}
                </span>
              </div>
            ))}
          </div>

          {/* Feature cards */}
          <div className="mt-10 grid grid-cols-3 gap-3">

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <FolderKanban
                size={24}
                className="mb-3 text-indigo-400"
              />

              <p className="text-sm font-semibold">
                Projects
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Stay organized
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <Users
                size={24}
                className="mb-3 text-emerald-400"
              />

              <p className="text-sm font-semibold">
                Teams
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Work together
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <ChartNoAxesCombined
                size={24}
                className="mb-3 text-amber-400"
              />

              <p className="text-sm font-semibold">
                Analytics
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Track growth
              </p>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="relative flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} FlowForge
          </span>

          <span className="flex items-center gap-1">
            Built for modern teams
            <ArrowUpRight size={13} />
          </span>
        </div>
      </div>

      {/* Right authentication panel */}
      <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12 sm:px-12">

        {/* Mobile brand */}
        <div className="mb-10 flex items-center gap-3 lg:hidden">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Layers3 size={24} />
          </div>

          <span className="text-2xl font-bold text-slate-900">
            FlowForge
          </span>
        </div>

        <div className="w-full max-w-md">
          {children}
        </div>

      </div>
    </div>
  )
}