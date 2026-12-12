import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useWorkspace } from '../features/workspace/workspaceContext'
import { useSummary } from '../features/workspace/insights'
import { WorkspacePage, PageMessage, cardClass, fieldClass } from '../features/workspace/WorkspacePage'

export default function Analytics() {
  const { workspace } = useWorkspace()
  const [days, setDays] = useState(30)
  const summary = useSummary(workspace?.id ?? '', days)
  return <WorkspacePage title="Analytics">
    <label className={cardClass + ' flex flex-wrap items-center gap-3 text-sm font-medium'}>Activity period
      <select className={fieldClass} value={days} onChange={event => setDays(Number(event.target.value))}>
        <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
      </select>
    </label>
    {summary.isPending && <div className="ff-skeleton h-64" role="status" aria-label="Loading analytics" />}
    {summary.isError && <PageMessage error>Unable to load analytics.</PageMessage>}
    {summary.data && <section className={cardClass + ' space-y-4'}>
      <h2 className="font-semibold">Task throughput</h2>
      <p className="text-sm text-slate-600">Task creation and completion events by UTC date.</p>
      <div className="h-72"><ResponsiveContainer width="100%" height="100%">
        <BarChart data={summary.data.daily}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" minTickGap={30} /><YAxis allowDecimals={false} /><Tooltip /><Legend />
          <Bar dataKey="created" name="Created" fill="#6366f1" isAnimationActive={false} /><Bar dataKey="completed" name="Completed" fill="#10b981" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer></div>
      <details className="text-sm"><summary className="cursor-pointer font-medium">View daily counts</summary>
        <table className="mt-2 w-full text-left"><thead><tr><th>Date</th><th>Created</th><th>Completed</th></tr></thead><tbody>
          {summary.data.daily.map(day => <tr key={day.day}><td>{day.day}</td><td>{day.created}</td><td>{day.completed}</td></tr>)}
        </tbody></table>
      </details>
    </section>}
  </WorkspacePage>
}
