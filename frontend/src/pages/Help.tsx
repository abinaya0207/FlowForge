import { Link } from 'react-router-dom'
import { cardClass } from '../features/workspace/WorkspacePage'

export default function Help() {
  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Help &amp; Support</h1>
    <div className={cardClass + ' space-y-3'}>
      <h2 className="font-semibold">Get started</h2>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
        <li>Create or join a workspace in <Link className="text-indigo-700 underline" to="/teams">Teams</Link>.</li>
        <li>Workspace owners and managers can create and organize <Link className="text-indigo-700 underline" to="/projects">Projects</Link>.</li>
        <li>Open <Link className="text-indigo-700 underline" to="/tasks">Tasks</Link> to assign work or move it between board columns.</li>
        <li>Review deadlines in the <Link className="text-indigo-700 underline" to="/calendar">Calendar</Link> and changes in <Link className="text-indigo-700 underline" to="/notifications">Notifications</Link>.</li>
      </ol>
    </div>
  </section>
}
