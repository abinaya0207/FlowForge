import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { useWorkspace } from '../features/workspace/workspaceContext'
import { useActivity } from '../features/workspace/insights'
import { formatStatus, workspacePath } from '../features/workspace/projectApi'
import { WorkspacePage, PageMessage, cardClass, fieldClass } from '../features/workspace/WorkspacePage'

export default function Notifications() {
  const { workspace } = useWorkspace()
  const client = useQueryClient()
  const activity = useActivity(workspace?.id ?? '', true)
  const read = useMutation({
    mutationFn: (event?: number) => api.post(workspacePath(workspace!.id) + '/notifications/read', null, { params: { event } }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['activity', workspace?.id] }) },
  })
  return <WorkspacePage title="Notifications">
    {activity.isPending && <div className="ff-skeleton h-28" role="status" aria-label="Loading notifications" />}
    {activity.isError && <PageMessage error>Unable to load notifications.</PageMessage>}
    {read.isError && <PageMessage error>Unable to update the read status.</PageMessage>}
    {activity.data?.length === 0 && <div className={cardClass + ' space-y-2'}><span className="ff-heading-icon"><Bell size={18} aria-hidden="true" /></span><h2 className="font-semibold">You’re up to date</h2><p className="text-sm text-slate-600">Team updates will appear here.</p></div>}
    {!!activity.data?.length && <>
      <button className={fieldClass} disabled={read.isPending || activity.data.every(event => event.read)} onClick={() => read.mutate(undefined)}>Mark all as read</button>
      <ul className={cardClass + ' divide-y divide-slate-100'}>
        {activity.data.map(event => <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
          <div><p className={event.read ? 'text-slate-600' : 'font-semibold'}>{event.actor} / {formatStatus(event.action)}</p>
            {event.projectId && event.taskId && event.action !== 'TASK_ARCHIVED' ? <Link className="text-indigo-700 hover:underline" to={'/tasks?project=' + event.projectId + '&task=' + event.taskId}>{event.subject}</Link> : <p>{event.subject}</p>}
            <p className="text-xs text-slate-600">{new Date(event.createdAt).toLocaleString()}</p>
          </div>
          {!event.read && <button className={fieldClass} disabled={read.isPending} onClick={() => read.mutate(event.id)}>Mark as read</button>}
        </li>)}
      </ul>
    </>}
  </WorkspacePage>
}
