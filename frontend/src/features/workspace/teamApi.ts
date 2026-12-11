import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'
import { workspacePath } from './projectApi'
import type { Workspace } from './workspaceContext'

export type Member = { id: string; fullName: string; email: string; role: Workspace['role']; active: boolean }
export type Invitation = { id: string; email: string; role: Workspace['role']; expiresAt: string }

export function useMembers(workspace: string) {
  return useQuery({
    queryKey: ['members', workspace],
    enabled: !!workspace,
    queryFn: async ({ signal }) => (await api.get<Member[]>(workspacePath(workspace) + '/members', { signal })).data,
  })
}
