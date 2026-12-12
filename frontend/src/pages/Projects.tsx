import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { CalendarDays, FolderKanban } from 'lucide-react'
import { InitialAvatar, StatusBadge, TaskProgress } from '../components/ResourceVisuals'
import ArchiveButton from '../components/ArchiveButton'
import { toast } from 'sonner'
import ProjectCollaborators from '../features/workspace/ProjectCollaborators'
import { useWorkspace, type Workspace } from '../features/workspace/workspaceContext'
import { WorkspacePage, PageMessage, cardClass, fieldClass, primaryClass } from '../features/workspace/WorkspacePage'
import { formatStatus, priorities, projectStatuses, workspacePath, type Project, type ProjectPage } from '../features/workspace/projectApi'

const pageSize = 12

function ProjectList({ workspace }: { workspace: Workspace }) {
  const client = useQueryClient()
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [order, setOrder] = useState('NEWEST')
  const [page, setPage] = useState(0)
  const [collaborators, setCollaborators] = useState<Project | null>(null)
  const [editing, setEditing] = useState<Project | 'new' | null>(workspace.role !== 'MEMBER' && params.has('new') ? 'new' : null)
  const path = workspacePath(workspace.id) + '/projects'
  const canManage = workspace.role !== 'MEMBER'
  const query = useQuery({
    queryKey: ['projects', workspace.id, search, status, priority, order, page],
    queryFn: async ({ signal }) => (await api.get<ProjectPage>(path, {
      signal, params: { q: search, status: status || undefined, priority: priority || undefined, order, page, size: pageSize },
    })).data,
  })
  const save = useMutation({
    mutationFn: async ({ input, project }: { input: object; project?: Project }) =>
      project ? api.put(path + '/' + project.id, input) : api.post(path, input),
    onSuccess: () => {
      setEditing(null)
      toast.success('Project saved')
      void client.invalidateQueries({ queryKey: ['projects', workspace.id] })
    },
  })
  const archive = useMutation({
    mutationFn: (project: Project) => api.delete(path + '/' + project.id, { params: { version: project.version } }),
    onSuccess: () => {
      setPage(0)
      toast.success('Project archived')
      void client.invalidateQueries({ queryKey: ['projects', workspace.id] })
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const project = editing && editing !== 'new' ? editing : undefined
    save.mutate({ project, input: {
      name: form.get('name'), description: form.get('description'), deadline: form.get('deadline') || null,
      priority: form.get('priority'), status: form.get('status'), version: project?.version,
    } })
  }
  const original = editing && editing !== 'new' ? editing : undefined
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">
      <input aria-label="Search projects" className={fieldClass} maxLength={120} placeholder="Search projects" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
      <select aria-label="Filter by status" className={fieldClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(0) }}>
        <option value="">All statuses</option>{projectStatuses.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}
      </select>
      <select aria-label="Filter by priority" className={fieldClass} value={priority} onChange={(event) => { setPriority(event.target.value); setPage(0) }}>
        <option value="">All priorities</option>{priorities.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}
      </select>
      <select aria-label="Sort projects" className={fieldClass} value={order} onChange={(event) => { setOrder(event.target.value); setPage(0) }}>
        <option value="NEWEST">Newest first</option><option value="NAME">Name</option><option value="DEADLINE">Deadline</option>
      </select>
      {canManage && <button className={primaryClass} onClick={() => { save.reset(); setEditing('new') }}>New project</button>}
    </div>
    {collaborators && <div className="space-y-2"><button className={fieldClass} onClick={() => setCollaborators(null)}>Close collaborators</button><ProjectCollaborators key={collaborators.id} project={collaborators} canManage={canManage} /></div>}
    {editing && <form key={original?.id ?? 'new'} className={cardClass + ' grid gap-3 sm:grid-cols-2'} onSubmit={submit}>
      <h2 className="font-semibold sm:col-span-2">{original ? 'Edit project' : 'New project'}</h2>
      <label className="grid gap-1 text-sm">Name<input className={fieldClass} name="name" maxLength={120} defaultValue={original?.name} required /></label>
      <label className="grid gap-1 text-sm">Deadline<input className={fieldClass} type="date" name="deadline" defaultValue={original?.deadline ?? ''} /></label>
      <label className="grid gap-1 text-sm sm:col-span-2">Description<textarea className={fieldClass} name="description" maxLength={2000} defaultValue={original?.description} /></label>
      <label className="grid gap-1 text-sm">Priority<select className={fieldClass} name="priority" defaultValue={original?.priority ?? 'MEDIUM'}>{priorities.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Status<select className={fieldClass} name="status" defaultValue={original?.status ?? 'PLANNED'}>{projectStatuses.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}</select></label>
      {save.isError && <PageMessage error>Unable to save this project. If it changed, reopen the latest version.</PageMessage>}
      <div className="flex gap-2 sm:col-span-2"><button className={primaryClass} disabled={save.isPending}>Save project</button><button type="button" className={fieldClass} onClick={() => setEditing(null)}>Cancel</button></div>
    </form>}
    {query.isPending && <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><span className="sr-only">Loading projects</span>{[0, 1, 2].map(slot => <div key={slot} className="ff-skeleton h-52" />)}</div>}
    {query.isError && <PageMessage error>Unable to load projects.</PageMessage>}
    {archive.isError && <PageMessage error>Unable to archive this project.</PageMessage>}
    {query.data && (query.data.items.length ? <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {query.data.items.map(project => <article key={project.id} className={cardClass + ' ff-interactive-card flex flex-col gap-3'}>
        <div className="flex items-start justify-between gap-3"><span className="ff-heading-icon"><FolderKanban size={20} aria-hidden="true" /></span><StatusBadge value={project.status} /></div>
        <h2 className="break-words text-lg font-semibold">{project.name}</h2>
        <div><StatusBadge value={project.priority} /></div>
        {project.description && <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{project.description}</p>}
        {project.deadline && <p className="flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={15} aria-hidden="true" /><time dateTime={project.deadline}>{project.deadline}</time></p>}
        <div className="mt-auto space-y-3 pt-2">
          <TaskProgress done={query.data.cards?.[project.id]?.done ?? 0} total={query.data.cards?.[project.id]?.total ?? 0} />
          <div className="flex flex-wrap gap-1">{query.data.cards?.[project.id]?.people.map((name, index) => <InitialAvatar key={name + index} name={name} />)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link className={fieldClass} to={'/tasks?project=' + project.id}>Open board</Link>
          <button className={fieldClass} onClick={() => setCollaborators(project)}>Collaborators</button>
        </div>
        {canManage && <div className="flex gap-2 pt-2">
          <button className={fieldClass} onClick={() => { save.reset(); setEditing(project) }}>Edit</button>
          <ArchiveButton kind="project" name={project.name} disabled={archive.isPending} onArchive={() => archive.mutate(project)} />
        </div>}
      </article>)}
    </div> : <PageMessage>No projects match these filters.</PageMessage>)}
    {!!query.data?.total && <nav aria-label="Project pagination" className="flex items-center gap-3 text-sm">
      <button className={fieldClass} disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page + 1}</span>
      <button className={fieldClass} disabled={(page + 1) * pageSize >= query.data.total} onClick={() => setPage(page + 1)}>Next</button>
    </nav>}
  </div>
}

export default function Projects() {
  const { workspace } = useWorkspace()
  const [params] = useSearchParams()
  return <WorkspacePage title="Projects">{workspace && <ProjectList key={workspace.id + params.toString()} workspace={workspace} />}</WorkspacePage>
}
