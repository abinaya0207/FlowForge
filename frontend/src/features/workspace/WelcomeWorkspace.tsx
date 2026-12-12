import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Boxes, FolderPlus, ListChecks, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import api from '../../lib/api'
import { useWorkspace, type Workspace } from './workspaceContext'
import { PageMessage, cardClass, primaryClass } from './WorkspacePage'

const steps = [
  { title: 'Create a workspace', icon: Boxes, description: 'Give your team a place to plan and collaborate.', to: '/teams' },
  { title: 'Start a project', icon: FolderPlus, description: 'Set the outcome, priority, and deadline.', to: '/projects?new=1' },
  { title: 'Add tasks', icon: ListChecks, description: 'Break work into steps and track it on the board.', to: '/tasks' },
  { title: 'Invite collaborators', icon: UsersRound, description: 'Share a one-time invitation with a teammate.', to: '/teams#invitations' },
]

export function DemoWorkspaceButton({ onWelcome = false }: { onWelcome?: boolean }) {
  const { setSelected } = useWorkspace()
  const cache = useQueryClient()
  const demo = useMutation({
    mutationFn: async () => (await api.post<Workspace>('/api/workspaces/demo')).data,
    onSuccess: workspace => {
      cache.setQueryData<Workspace[]>(['workspaces'], current => [workspace, ...(current ?? []).filter(item => item.id !== workspace.id)])
      setSelected(workspace.id)
      toast.success('Your private demo workspace is ready')
    },
  })
  return <div className="space-y-2">
    <button type="button" className={onWelcome ? 'rounded-xl border border-indigo-300/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10' : primaryClass}
      disabled={demo.isPending} onClick={() => demo.mutate()}>{demo.isPending ? 'Preparing demo...' : 'Open private demo workspace'}</button>
    {demo.isError && <PageMessage error>Unable to open the demo workspace. Please try again.</PageMessage>}
  </div>
}

export default function WelcomeWorkspace() {
  return <div className="space-y-5">
    <section className="ff-hero space-y-4">
      <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Welcome to FlowForge</h2>
      <p className="max-w-xl text-sm leading-relaxed text-indigo-100">Set up your team or explore a private example with sample projects and tasks.</p>
      <div className="flex flex-wrap gap-2">
        <Link className={primaryClass} to="/teams">Create a workspace <ArrowRight size={16} aria-hidden="true" /></Link>
        <DemoWorkspaceButton onWelcome />
      </div>
    </section>
    <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {steps.map(({ title, icon: Icon, description, to }) => <li key={title} className={cardClass}>
        <Icon size={20} className="mb-3 text-indigo-500" aria-hidden="true" />
        {to === '/teams' ? <Link to={to} className="font-semibold text-indigo-700">{title}</Link> : <h3 className="font-semibold">{title}</h3>}
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </li>)}
    </ol>
  </div>
}
