export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const
export const projectStatuses = ['PLANNED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED'] as const
export type Priority = typeof priorities[number]
export type ProjectStatus = typeof projectStatuses[number]
export type Project = {
  id: string
  workspaceId: string
  ownerId: string
  name: string
  description: string
  deadline: string | null
  priority: Priority
  status: ProjectStatus
  version: number
}
export type ProjectPage = { items: Project[]; total: number; page: number; size: number; cards?: Record<string, { total: number; done: number; people: string[] }> }
export const workspacePath = (id: string) => '/api/workspaces/' + id
export const formatStatus = (value: string) => (value === 'TODO' ? 'TO_DO' : value).toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
