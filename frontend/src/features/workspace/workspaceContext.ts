import { createContext, useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'

export type Workspace = { id: string; name: string; role: 'OWNER' | 'MANAGER' | 'MEMBER'; demo?: boolean }
export const WorkspaceContext = createContext<{ selected: string; setSelected: (id: string) => void } | null>(null)

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('Workspace context is missing')
  const { selected, setSelected } = context
  const query = useQuery({
    queryKey: ['workspaces'],
    queryFn: async ({ signal }) => (await api.get<Workspace[]>('/api/workspaces', { signal })).data,
  })
  const workspace = query.data?.find(({ id }) => id === selected) ?? query.data?.[0]
  return { ...query, workspace, setSelected }
}
