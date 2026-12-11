import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import api from '../../lib/api'
import { useMembers } from './teamApi'
import { workspacePath, type Project } from './projectApi'
import { cardClass, fieldClass, PageMessage } from './WorkspacePage'

type Collaborator = { id: string; fullName: string; owner: boolean }

export default function ProjectCollaborators({ project, canManage }: { project: Project; canManage: boolean }) {
  const client = useQueryClient()
  const path = workspacePath(project.workspaceId) + '/projects/' + project.id + '/collaborators'
  const key = ['project-collaborators', project.workspaceId, project.id]
  const members = useMembers(project.workspaceId)
  const query = useQuery({ queryKey: key, queryFn: async ({ signal }) => (await api.get<Collaborator[]>(path, { signal })).data })
  const change = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api.put(path + '/' + id, { active }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: key }) },
  })
  const candidates = members.data?.filter(member => member.active && !query.data?.some(existing => existing.id === member.id)) ?? []
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = String(new FormData(event.currentTarget).get('collaborator') ?? '')
    if (id) change.mutate({ id, active: true })
  }

  return <section className={cardClass + ' space-y-3'}>
    <h2 className="font-semibold">{project.name} collaborators</h2>
    {query.isPending && <PageMessage>Loading collaborators...</PageMessage>}
    {(query.isError || change.isError) && <PageMessage error>Unable to load or update collaborators.</PageMessage>}
    {query.data?.map(person => <div key={person.id} className="flex flex-wrap items-center gap-3 text-sm">
      <span>{person.fullName}{person.owner ? ' (owner)' : ''}</span>
      {canManage && !person.owner && <button className={fieldClass} disabled={change.isPending}
        onClick={() => change.mutate({ id: person.id, active: false })}>Remove</button>}
    </div>)}
    {canManage && candidates.length > 0 && <form className="flex flex-wrap gap-2" onSubmit={add}>
      <select aria-label="Select collaborator" name="collaborator" className={fieldClass} required defaultValue="">
        <option value="">Select a member</option>{candidates.map(member => <option key={member.id} value={member.id}>{member.fullName}</option>)}
      </select><button className={fieldClass} disabled={change.isPending}>Add collaborator</button>
    </form>}
  </section>
}
