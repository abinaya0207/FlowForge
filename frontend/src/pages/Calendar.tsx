import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { useWorkspace } from '../features/workspace/workspaceContext'
import { formatStatus, workspacePath } from '../features/workspace/projectApi'
import { WorkspacePage, PageMessage, cardClass, fieldClass } from '../features/workspace/WorkspacePage'

type Deadline = { id: string; projectId: string; kind: 'PROJECT' | 'TASK'; title: string; deadline: string; status: string }
const dateKey = (date: Date) => date.toISOString().slice(0, 10)
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const formatMonth = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })

export default function Calendar() {
  const { workspace } = useWorkspace()
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))
  })
  const year = month.getUTCFullYear()
  const index = month.getUTCMonth()
  const last = new Date(Date.UTC(year, index + 1, 0))
  const from = dateKey(month)
  const to = dateKey(last)
  const query = useQuery({
    queryKey: ['calendar', workspace?.id, from], enabled: !!workspace,
    queryFn: async ({ signal }) => (await api.get<Deadline[]>(workspacePath(workspace!.id) + '/calendar', { signal, params: { from, to } })).data,
  })
  return <WorkspacePage title="Calendar">
    <div className={cardClass + ' flex flex-wrap items-center gap-3'}>
      <button className={fieldClass} onClick={() => setMonth(new Date(Date.UTC(year, index - 1, 1)))}>Previous month</button>
      <h2 className="font-semibold">{formatMonth.format(month)}</h2>
      <button className={fieldClass} onClick={() => setMonth(new Date(Date.UTC(year, index + 1, 1)))}>Next month</button>
    </div>
    {query.isPending && <PageMessage>Loading deadlines...</PageMessage>}
    {query.isError && <PageMessage error>Unable to load deadlines.</PageMessage>}
    {query.data && <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
        {weekdays.map(day => <span key={day} className="p-2 text-center text-sm font-medium">{day}</span>)}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: month.getUTCDay() }, (_, index) => <div key={'padding-' + index} aria-hidden="true" className="border-b border-r border-slate-100 bg-slate-50" />)}
        {Array.from({ length: last.getUTCDate() }, (_, index) => {
          const day = index + 1
          const date = dateKey(new Date(Date.UTC(year, month.getUTCMonth(), day)))
          return <div key={date} className="min-h-20 min-w-0 space-y-1 border-b border-r border-slate-100 p-2 text-xs">
            <time dateTime={date} className="font-semibold">{day}</time>
            {query.data.filter(event => event.deadline === date).map(event => <Link key={event.kind + event.id}
              className="block truncate rounded bg-indigo-50 px-1 py-0.5 text-indigo-800 hover:underline"
              to={event.kind === 'TASK' ? '/tasks?project=' + event.projectId + '&task=' + event.id : '/projects?q=' + encodeURIComponent(event.title)}
              title={event.title}>{event.title}</Link>)}
          </div>
        })}
      </div>
    </div>}
    {query.data?.length === 0 && <PageMessage>No deadlines this month.</PageMessage>}
    {!!query.data?.length && <ul className={cardClass + ' divide-y divide-slate-100 md:hidden'}>
      {query.data.map(entry => <li key={entry.kind + entry.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
        <Link className="font-medium text-indigo-700 hover:underline" to={entry.kind === 'TASK'
          ? '/tasks?project=' + entry.projectId + '&task=' + entry.id : '/projects?q=' + encodeURIComponent(entry.title)}>{entry.title}</Link>
        <span className="text-slate-600">{formatStatus(entry.kind)} / {formatStatus(entry.status)} / <time dateTime={entry.deadline}>{entry.deadline}</time></span>
      </li>)}
    </ul>}
  </WorkspacePage>
}
