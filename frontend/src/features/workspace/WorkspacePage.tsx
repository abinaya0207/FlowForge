import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Boxes } from 'lucide-react'
import { useWorkspace } from './workspaceContext'

export const fieldClass = 'ff-field rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'
export const primaryClass = 'ff-primary inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50'
export const cardClass = 'ff-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

export function PageMessage({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} className={error ? 'rounded-lg bg-red-50 p-4 text-sm text-red-800' : 'rounded-lg bg-slate-100 p-4 text-sm text-slate-700'}>{children}</p>
}

export function WorkspacePage({ title, children, empty }: { title: string; children: ReactNode; empty?: ReactNode }) {
  const { data, workspace, setSelected, isPending, isError } = useWorkspace()
  return <section className="space-y-5">
    <div className="ff-page-heading flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3"><span className="ff-heading-icon"><Boxes size={21} aria-hidden="true" /></span><h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1></div>
      {workspace && <label className="flex items-center gap-2 text-sm text-slate-600">
        Workspace
        <select className={fieldClass} value={workspace.id} onChange={(event) => setSelected(event.target.value)}>
          {data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>}
    </div>
    {isPending && <div role="status"><span className="sr-only">Loading workspaces</span>
      <div className="h-16 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
    </div>}
    {isError && <PageMessage error>Unable to load your workspaces.</PageMessage>}
    {!isPending && !isError && !workspace && (empty ?? <PageMessage>Create a workspace or accept an invitation in <Link to="/teams" className="font-semibold text-indigo-700 underline">Teams</Link>.</PageMessage>)}
    {workspace?.demo && <p className="ff-demo-note">Private demo workspace <span>Sample projects and tasks are isolated to your account.</span></p>}
    {workspace && children}
  </section>
}
