import { formatStatus } from '../features/workspace/projectApi'

const tones: Record<string, string> = {
  COMPLETED: 'green', DONE: 'green', IN_PROGRESS: 'blue', REVIEW: 'purple',
  ON_HOLD: 'amber', URGENT: 'red', HIGH: 'amber', MEDIUM: 'blue', LOW: 'neutral',
}

export function StatusBadge({ value }: { value: string }) {
  return <span className="ff-badge" data-tone={tones[value] ?? 'neutral'}><span aria-hidden="true" />{formatStatus(value)}</span>
}

export function InitialAvatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return <span className="ff-avatar" title={name} aria-label={name} role="img">{initials}</span>
}

export function TaskProgress({ done, total }: { done: number; total: number }) {
  return <div className="space-y-1.5">
    <div className="flex justify-between gap-2 text-xs text-slate-600"><span>Task progress</span><span>{done} / {total}</span></div>
    <progress className="ff-progress" aria-label="Task progress" value={done} max={total || 1} />
  </div>
}
