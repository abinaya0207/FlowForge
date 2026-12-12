import type { ReactNode } from 'react'
import { CalendarDays, FolderKanban, Layers3, Users } from 'lucide-react'

const features = [
  { title: 'Projects and tasks', detail: 'Plan work and follow it from the board to completion.', icon: FolderKanban },
  { title: 'Workspace collaboration', detail: 'Assign work, share updates, and manage team access.', icon: Users },
  { title: 'Deadlines and reporting', detail: 'See what is due and track progress as work changes.', icon: CalendarDays },
]

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-dvh bg-white lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
    <aside aria-label="About FlowForge" className="hidden flex-col justify-between bg-slate-950 px-12 py-10 text-white lg:flex xl:px-16">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-indigo-600"><Layers3 size={24} aria-hidden="true" /></span>
        <span className="text-xl font-semibold tracking-tight">FlowForge</span>
      </div>
      <div className="max-w-lg py-14">
        <p className="max-w-md text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Plan projects and keep your team on track</p>
        <ul className="mt-9 divide-y divide-slate-800 border-y border-slate-800">
          {features.map(({ title, detail, icon: Icon }) => <li key={title} className="flex gap-4 py-4">
            <Icon size={21} aria-hidden="true" className="mt-0.5 shrink-0 text-indigo-300" />
            <div><p className="font-medium">{title}</p><p className="mt-1 text-sm leading-relaxed text-slate-400">{detail}</p></div>
          </li>)}
        </ul>
      </div>
      <p className="text-xs text-slate-400">FlowForge project management</p>
    </aside>
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-10 sm:px-12">
      <div className="mb-8 flex w-full max-w-md items-center gap-3 lg:hidden">
        <span className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white"><Layers3 size={22} aria-hidden="true" /></span>
        <span className="text-xl font-semibold tracking-tight">FlowForge</span>
      </div>
      <div className="ff-auth-form w-full max-w-md">{children}</div>
    </div>
  </main>
}
