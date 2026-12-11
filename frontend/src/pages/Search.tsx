import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../lib/api'
import { useWorkspace } from '../features/workspace/workspaceContext'
import { PageMessage, cardClass } from '../features/workspace/WorkspacePage'

type Result = { id: string; workspaceId: string; projectId: string; workspaceName: string; kind: 'TASK' | 'PROJECT'; title: string }

export default function Search() {
  const [params] = useSearchParams()
  const { setSelected } = useWorkspace()
  const q = (params.get('q') ?? '').trim().slice(0, 120)
  const query = useQuery({
    queryKey: ['global-search', q], enabled: q.length >= 2,
    queryFn: async ({ signal }) => (await api.get<Result[]>('/api/search', { signal, params: { q } })).data,
  })
  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Search</h1>
    {q.length < 2 && <PageMessage>Enter at least two characters to search your workspaces.</PageMessage>}
    {q.length >= 2 && query.isPending && <PageMessage>Searching...</PageMessage>}
    {query.isError && <PageMessage error>Unable to search your workspaces.</PageMessage>}
    {query.data?.length === 0 && <PageMessage>No results for {q}.</PageMessage>}
    {!!query.data?.length && <ul className={cardClass + ' divide-y divide-slate-100'}>
      {query.data.map(result => <li key={result.kind + result.id} className="py-3">
        <Link className="font-semibold text-indigo-700 hover:underline" onClick={() => setSelected(result.workspaceId)} to={result.kind === 'TASK'
          ? '/tasks?project=' + result.projectId + '&task=' + result.id : '/projects?q=' + encodeURIComponent(result.title)}>{result.title}</Link>
        <p className="text-sm text-slate-600">{result.workspaceName} / {result.kind === 'TASK' ? 'Task' : 'Project'}</p>
      </li>)}
    </ul>}
  </section>
}
