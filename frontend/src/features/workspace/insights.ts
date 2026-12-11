import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'
import { workspacePath } from './projectApi'

export type Summary = {
  totals: { projects: number; activeTasks: number; completedTasks: number; members: number }
  daily: { day: string; created: number; completed: number }[]
  distribution: { state: string; count: number }[]
  projects: { id: string; name: string; status: string; total: number; completed: number }[]
}
export type Activity = {
  id: number; actor: string; action: string; subject: string; taskId: string | null; projectId: string | null
  createdAt: string; read: boolean
}

export function useSummary(workspace: string, days: number) {
  return useQuery({
    queryKey: ['summary', workspace, days], enabled: !!workspace,
    queryFn: async ({ signal }) => (await api.get<Summary>(workspacePath(workspace) + '/summary', { signal, params: { days } })).data,
  })
}

export function useActivity(workspace: string, notifications = false) {
  return useQuery({
    queryKey: ['activity', workspace, notifications], enabled: !!workspace,
    queryFn: async ({ signal }) => (await api.get<Activity[]>(workspacePath(workspace) + '/activity', { signal, params: { notifications } })).data,
    refetchInterval: 30_000,
  })
}
