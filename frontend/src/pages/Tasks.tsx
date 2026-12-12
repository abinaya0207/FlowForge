import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import api from '../lib/api'
import { CalendarDays, GripVertical, UserRound } from 'lucide-react'
import { InitialAvatar, StatusBadge, TaskProgress } from '../components/ResourceVisuals'
import ArchiveButton from '../components/ArchiveButton'
import { toast } from 'sonner'
import { useAuthStore } from '../store/authStore'
import { PageMessage, WorkspacePage, cardClass, fieldClass, primaryClass } from '../features/workspace/WorkspacePage'
import { formatStatus, priorities, workspacePath, type Priority, type Project, type ProjectPage } from '../features/workspace/projectApi'
import { useMembers } from '../features/workspace/teamApi'
import { useWorkspace, type Workspace } from '../features/workspace/workspaceContext'

const states = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const
type State = typeof states[number]
type Task = {
  id: string; title: string; description: string; assigneeId: string | null; createdBy: string
  state: State; priority: Priority; deadline: string | null; position: number; version: number
}
type Detail = {
  task: Task
  checklist: { id: string; title: string; completed: boolean }[]
  comments: { id: string; author: string; body: string; createdAt: string }[]
  history: { id: number; actor: string; action: string; createdAt: string }[]
}

function TaskCard({ task, assignee, canEdit, onOpen, onMove }: {
  task: Task; assignee?: string; canEdit: boolean; onOpen: () => void; onMove: (state: State) => void
}) {
  const { setNodeRef: setDragRef, transform: coordinates, isDragging, attributes, listeners } = useDraggable({ id: task.id, disabled: !canEdit })
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: 'before:' + task.id, data: { state: task.state, beforeId: task.id } })
  const transform = coordinates ? 'translate(' + coordinates.x + 'px, ' + coordinates.y + 'px)' : undefined
  return <article ref={setDropRef} className={isOver ? 'rounded-lg ring-2 ring-indigo-400' : ''}>
    <div ref={setDragRef} style={{ transform }} className={cardClass + ' ff-interactive-card relative space-y-3 !p-3.5 ' + (isDragging ? 'z-10 shadow-lg' : '')}>
      <div className="flex justify-between gap-2">
        <button className="min-w-0 break-words text-left font-semibold text-slate-900 hover:text-indigo-700" onClick={onOpen}>{task.title}</button>
        {canEdit && <button type="button" className="shrink-0 touch-none text-xs text-slate-600" aria-label={'Drag ' + task.title} {...attributes} {...listeners}><GripVertical size={18} aria-hidden="true" /></button>}
      </div>
      {task.description && <p className="line-clamp-2 break-words text-xs leading-relaxed text-slate-600">{task.description}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge value={task.priority} />
        {assignee ? <InitialAvatar name={assignee} /> : <span className="flex items-center gap-1 text-xs text-slate-600"><UserRound size={13} aria-hidden="true" /> Unassigned</span>}</div>
      {task.deadline && <p className="flex items-center gap-1.5 text-xs text-slate-600"><CalendarDays size={14} aria-hidden="true" /><time dateTime={task.deadline}>{task.deadline}</time></p>}
      {canEdit && <select className={fieldClass + ' w-full'} aria-label={'Move ' + task.title} value={task.state} onChange={event => onMove(event.target.value as State)}>
        {states.map(state => <option key={state} value={state}>{formatStatus(state)}</option>)}
      </select>}
    </div>
  </article>
}

function BoardColumn({ state, tasks, assignees, canEdit, open, move }: {
  state: State; tasks: Task[]; assignees: Map<string, string>; canEdit: (task: Task) => boolean
  open: (task: Task) => void; move: (task: Task, state: State) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'column:' + state, data: { state } })
  return <section ref={setNodeRef} data-state={state} className={'ff-lane min-h-40 min-w-0 space-y-3 rounded-xl p-3 ' + (isOver ? 'bg-indigo-100' : 'bg-slate-100')}>
    <h2 className="flex items-center justify-between gap-2 text-sm font-semibold"><span>{formatStatus(state)}</span><span className="rounded-full bg-white px-2 py-0.5 text-xs">{tasks.length}</span></h2>
    {!tasks.length && <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-600">No tasks in this column.</p>}
    {tasks.map(task => <TaskCard key={task.id} task={task} assignee={assignees.get(task.assigneeId ?? '')} canEdit={canEdit(task)} onOpen={() => open(task)} onMove={state => move(task, state)} />)}
  </section>
}

function TaskBoard({ workspace, project }: { workspace: Workspace; project: string }) {
  const client = useQueryClient()
  const user = useAuthStore(state => state.user)
  const base = workspacePath(workspace.id) + '/projects/' + project + '/tasks'
  const queryKey = ['tasks', workspace.id, project]
  const [params] = useSearchParams()
  const [selected, setSelected] = useState<string | 'new' | null>(params.get('task'))
  const [message, setMessage] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))
  const tasks = useQuery({ queryKey, queryFn: async ({ signal }) => (await api.get<Task[]>(base, { signal })).data })
  const members = useMembers(workspace.id)
  const assignees = new Map(members.data?.map(person => [person.id, person.fullName]))
  const detail = useQuery({
    queryKey: [...queryKey, selected],
    enabled: !!selected && selected !== 'new',
    queryFn: async ({ signal }) => (await api.get<Detail>(base + '/' + selected, { signal })).data,
  })
  const task = selected !== 'new' ? detail.data?.task : undefined
  const collaborators = useQuery({
    queryKey: ['project-collaborators', workspace.id, project],
    queryFn: async ({ signal }) => (await api.get<{ id: string }[]>(workspacePath(workspace.id) + '/projects/' + project + '/collaborators', { signal })).data,
  })
  const canEdit = (entry: Task) => workspace.role !== 'MEMBER' || entry.assigneeId === user?.id || entry.createdBy === user?.id || Boolean(collaborators.data?.some(person => person.id === user?.id))
  const update = useMutation({
    mutationFn: (request: () => Promise<unknown>) => request(),
    onSuccess: () => { setMessage(''); void client.invalidateQueries({ queryKey }) },
    onError: () => { setMessage('Unable to save the change. Refresh the board if another member updated the task.'); void client.invalidateQueries({ queryKey }) },
  })

  function move(entry: Task, state: State, beforeId?: string) {
    if (update.isPending || !canEdit(entry) || beforeId === entry.id) return
    update.mutate(() => api.patch(base + '/' + entry.id + '/position', { state, beforeId, version: entry.version }))
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const entry = tasks.data?.find(candidate => candidate.id === active.id)
    const target = over?.data.current as { state: State; beforeId?: string } | undefined
    if (entry && target) move(entry, target.state, target.beforeId)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const input = {
      title: data.get('title'), description: data.get('description'), state: data.get('state'),
      priority: data.get('priority'), deadline: data.get('deadline') || null,
      assigneeId: data.get('assigneeId') || null, version: task?.version,
    }
    update.mutate(() => task ? api.put(base + '/' + task.id, input) : api.post(base, input), {
      onSuccess: () => { if (!task) setSelected(null) },
    })
  }

  function addText(event: FormEvent<HTMLFormElement>, field: 'title' | 'body', suffix: string) {
    event.preventDefault()
    const form = event.currentTarget
    const value = String(new FormData(form).get(field)).trim()
    if (value && task) update.mutate(() => api.post(base + '/' + task.id + suffix, { [field]: value }), { onSuccess: () => form.reset() })
  }

  return <div className="space-y-4">
    <button className={primaryClass} onClick={() => setSelected('new')}>New task</button>
    {message && <PageMessage error>{message}</PageMessage>}
    {tasks.isPending && <PageMessage>Loading tasks...</PageMessage>}
    {tasks.isError && <PageMessage error>Unable to load the board.</PageMessage>}
    {tasks.data && <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {states.map(state => <BoardColumn key={state} state={state} tasks={tasks.data.filter(task => task.state === state)}
          assignees={assignees} canEdit={canEdit} open={task => setSelected(task.id)} move={move} />)}
      </div>
    </DndContext>}
    {selected && <section className={cardClass + ' space-y-4'} aria-label="Task details">
      <div className="flex justify-between gap-2"><h2 className="text-lg font-semibold">{task?.title ?? (selected === 'new' ? 'New task' : 'Task details')}</h2><button className={fieldClass} onClick={() => setSelected(null)}>Close</button></div>
      {selected !== 'new' && detail.isPending && <PageMessage>Loading task...</PageMessage>}
      {selected !== 'new' && detail.isError && <PageMessage error>Unable to load the task.</PageMessage>}
      {(selected === 'new' || (task && canEdit(task))) && <form key={(task?.id ?? 'new') + ':' + (task?.version ?? '')} className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <label className="grid gap-1 text-sm">Title<input className={fieldClass} name="title" required maxLength={160} defaultValue={task?.title} /></label>
        <label className="grid gap-1 text-sm">Due date<input className={fieldClass} name="deadline" type="date" defaultValue={task?.deadline ?? ''} /></label>
        <label className="grid gap-1 text-sm sm:col-span-2">Description<textarea className={fieldClass} name="description" maxLength={4000} defaultValue={task?.description} /></label>
        <label className="grid gap-1 text-sm">Status<select className={fieldClass} name="state" defaultValue={task?.state ?? 'TODO'}>{states.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Priority<select className={fieldClass} name="priority" defaultValue={task?.priority ?? 'MEDIUM'}>{priorities.map(value => <option key={value} value={value}>{formatStatus(value)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Assignee<select className={fieldClass} name="assigneeId" defaultValue={task?.assigneeId ?? ''}>
          <option value="">Unassigned</option>{members.data?.filter(member => member.active).map(member => <option key={member.id} value={member.id}>{member.fullName}</option>)}
        </select></label>
        <div className="flex items-end gap-2">
          <button className={primaryClass} disabled={update.isPending}>Save task</button>
          {task && <ArchiveButton kind="task" name={task.title} disabled={update.isPending} onArchive={() => {
            update.mutate(() => api.delete(base + '/' + task.id, { params: { version: task.version } }), {
              onSuccess: () => { setSelected(null); toast.success('Task archived') },
            })
          }} />}
        </div>
      </form>}
      {task && !canEdit(task) && <p className="whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>}
      {task && detail.data && <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="font-semibold">Checklist</h3>
          <TaskProgress done={detail.data.checklist.filter(item => item.completed).length} total={detail.data.checklist.length} />
          {!detail.data.checklist.length && <p className="text-sm text-slate-600">No subtasks yet.</p>}
          {detail.data.checklist.map(item => <label key={item.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={item.completed} disabled={update.isPending || !canEdit(task)} onChange={event => {
              const completed = event.target.checked
              update.mutate(() => api.patch(base + '/' + task.id + '/checklist/' + item.id, { completed }))
            }} />{item.title}
          </label>)}
          {canEdit(task) && <form className="flex flex-wrap gap-2" onSubmit={event => addText(event, 'title', '/checklist')}>
            <input aria-label="Subtask title" placeholder="Subtask title" className={fieldClass} name="title" maxLength={160} required /><button className={fieldClass} disabled={update.isPending}>Add subtask</button>
          </form>}
          <h3 className="font-semibold">Activity</h3>
          {detail.data.history.map(event => <p key={event.id} className="text-sm text-slate-600">{event.actor} / {formatStatus(event.action)} / {new Date(event.createdAt).toLocaleString()}</p>)}
        </div>
        <div className="space-y-3">
          <h3 className="font-semibold">Comments</h3>
          <form className="space-y-2" onSubmit={event => addText(event, 'body', '/comments')}>
            <textarea aria-label="New comment" className={fieldClass + ' w-full'} name="body" maxLength={2000} required /><button className={primaryClass} disabled={update.isPending}>Post comment</button>
          </form>
          {detail.data.comments.map(comment => <div key={comment.id} className="rounded-lg bg-slate-50 p-3 text-sm">
            <p className="font-semibold">{comment.author} <span className="font-normal text-slate-600">{new Date(comment.createdAt).toLocaleString()}</span></p>
            <p className="whitespace-pre-wrap break-words">{comment.body}</p>
          </div>)}
        </div>
      </div>}
    </section>}
  </div>
}

export default function Tasks() {
  const { workspace } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const projects = useQuery({
    queryKey: ['project-options', workspace?.id],
    enabled: !!workspace,
    queryFn: async ({ signal }) => (await api.get<ProjectPage>(workspacePath(workspace!.id) + '/projects', { signal, params: { size: 100, order: 'NAME' } })).data.items,
  })
  const requested = params.get('project')
  const selectedProject = projects.data?.find(project => project.id === requested)
  const linked = useQuery({
    queryKey: ['linked-project', workspace?.id, requested],
    enabled: !!workspace && !!requested && !!projects.data && !selectedProject,
    queryFn: async ({ signal }) => (await api.get<Project>(workspacePath(workspace!.id) + '/projects/' + encodeURIComponent(requested!), { signal })).data,
  })
  const project = selectedProject ?? linked.data ?? (!requested || linked.isError ? projects.data?.[0] : undefined)
  const options = linked.data && !selectedProject ? [...(projects.data ?? []), linked.data] : projects.data
  return <WorkspacePage title="Tasks">
    {projects.isPending && <PageMessage>Loading projects...</PageMessage>}
    {projects.isError && <PageMessage error>Unable to load projects.</PageMessage>}
    {linked.isFetching && <PageMessage>Opening project...</PageMessage>}
    {linked.isError && <PageMessage error>This project is unavailable in the selected workspace.</PageMessage>}
    {projects.data?.length === 0 && <PageMessage>Create a project before adding tasks.</PageMessage>}
    {workspace && project && <>
      <label className="flex flex-wrap items-center gap-2 text-sm">Project
        <select className={fieldClass} value={project.id} onChange={event => setParams({ project: event.target.value })}>
          {options?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <TaskBoard key={project.id + (params.get('task') ?? '')} workspace={workspace} project={project.id} />
    </>}
  </WorkspacePage>
}
