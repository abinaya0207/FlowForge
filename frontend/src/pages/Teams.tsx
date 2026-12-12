import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { isAxiosError } from 'axios'
import { DemoWorkspaceButton } from '../features/workspace/WelcomeWorkspace'
import { toast } from 'sonner'
import { InitialAvatar, StatusBadge } from '../components/ResourceVisuals'
import { WorkspacePage, PageMessage, cardClass, fieldClass, primaryClass } from '../features/workspace/WorkspacePage'
import { useWorkspace, type Workspace } from '../features/workspace/workspaceContext'
import { formatStatus, workspacePath } from '../features/workspace/projectApi'
import { useMembers, type Invitation } from '../features/workspace/teamApi'

function invitationError(error: unknown) {
  if (!isAxiosError<{ detail?: string }>(error)) return 'Unable to create the invitation. Please try again.'
  const detail = error.response?.data?.detail
  if (error.response?.status === 409) {
    return detail === 'This user is already a member' ? 'This email already belongs to a member of this workspace.'
      : 'An invitation is already pending for this email. Revoke it before sending another.'
  }
  if (error.response?.status === 400) return 'Enter a valid email address and choose a workspace role.'
  if (error.response?.status === 403) return 'You do not have permission to invite someone with that role.'
  return 'Unable to create the invitation. Please try again.'
}

function Team({ workspace }: { workspace: Workspace }) {
  const client = useQueryClient()
  const base = workspacePath(workspace.id)
  const owner = workspace.role === 'OWNER'
  const manager = workspace.role !== 'MEMBER'
  const [inviteCode, setInviteCode] = useState('')
  const members = useMembers(workspace.id)
  const invitations = useQuery({
    queryKey: ['invitations', workspace.id],
    enabled: manager,
    queryFn: async ({ signal }) => (await api.get<Invitation[]>(base + '/invitations', { signal })).data,
  })
  const change = useMutation({
    mutationFn: (operation: () => Promise<unknown>) => operation(),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['members', workspace.id] })
      void client.invalidateQueries({ queryKey: ['invitations', workspace.id] })
      void client.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })

  const inviteMember = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: FormDataEntryValue | null }) =>
      (await api.post<{ code: string }>(base + '/invitations', { email, role })).data,
    onSuccess: ({ code }) => {
      setInviteCode(code)
      toast.success('Invitation created')
      void client.invalidateQueries({ queryKey: ['invitations', workspace.id] })
    },
  })
  const [inviteValidation, setInviteValidation] = useState('')

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setInviteCode('')
    const email = String(data.get('email') ?? '').trim().toLowerCase()
    inviteMember.reset()
    setInviteValidation('')
    if (members.data?.some(member => member.active && member.email.toLowerCase() === email)) {
      setInviteValidation('This email already belongs to a member of this workspace.')
      return
    }
    inviteMember.mutate({ email, role: data.get('role') }, { onSuccess: () => form.reset() })
  }

  return <div className="space-y-4">
    <div className={cardClass + ' space-y-3'}>
      <h2 className="font-semibold">{workspace.name}</h2>
      <p className="text-sm text-slate-600">Your role is {formatStatus(workspace.role)}.</p>
      {owner && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault()
        const name = new FormData(event.currentTarget).get('name')
        change.mutate(() => api.patch(base, { name }))
      }}>
        <label className="grid gap-1 text-sm">Workspace name<input key={workspace.name} name="name" className={fieldClass} defaultValue={workspace.name} required maxLength={100} /></label>
        <button className={fieldClass} disabled={change.isPending}>Rename</button>
      </form>}
    </div>
    {change.isError && <PageMessage error>Unable to apply the workspace change. Check the details and try again.</PageMessage>}
    <div className={cardClass + ' space-y-3'}>
      <h2 className="font-semibold">Members</h2>
      {members.isPending && <PageMessage>Loading members...</PageMessage>}
      {members.isError && <PageMessage error>Unable to load members.</PageMessage>}
      {members.data?.map(member => <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2 text-sm">
        <div className="flex min-w-0 items-center gap-3"><InitialAvatar name={member.fullName} /><div><p className="font-semibold">{member.fullName}</p><p className="break-all text-slate-600">{member.email}</p></div></div>
        {owner && member.role !== 'OWNER' ? <div className="flex flex-wrap gap-2">
          <select aria-label={'Role for ' + member.fullName} className={fieldClass} value={member.role} disabled={change.isPending} onChange={event => {
            const role = event.target.value
            change.mutate(() => api.patch(base + '/members/' + member.id, { role, active: member.active }))
          }}><option value="MEMBER">Member</option><option value="MANAGER">Manager</option></select>
          <button className={fieldClass} disabled={change.isPending} onClick={() =>
            change.mutate(() => api.patch(base + '/members/' + member.id, { role: member.role, active: !member.active }))
          }>{member.active ? 'Deactivate' : 'Restore'}</button>
        </div> : <StatusBadge value={member.active ? member.role : 'INACTIVE'} />}
      </div>)}
    </div>
    {manager && !workspace.demo && <div id="invitations" className={cardClass + ' space-y-3 scroll-mt-24'}>
      <h2 className="font-semibold">Invitations</h2>
      <form className="flex flex-wrap items-end gap-2" onSubmit={invite}>
        <label className="grid gap-1 text-sm">Email<input className={fieldClass} name="email" type="email" maxLength={255} required /></label>
        <label className="grid gap-1 text-sm">Role<select className={fieldClass} name="role"><option value="MEMBER">Member</option>{owner && <option value="MANAGER">Manager</option>}</select></label>
        <button className={primaryClass} disabled={inviteMember.isPending}>Create invitation</button>
      </form>
      {(inviteValidation || inviteMember.isError) && <PageMessage error>{inviteValidation || invitationError(inviteMember.error)}</PageMessage>}
      {inviteCode && <label className="grid gap-1 text-sm">Share this one-time invitation code directly with the recipient
        <input className={fieldClass + ' max-w-lg font-mono'} readOnly value={inviteCode} onFocus={event => event.currentTarget.select()} />
      </label>}
      {invitations.isError && <PageMessage error>Unable to load pending invitations.</PageMessage>}
      {invitations.data?.map(invitation => <div key={invitation.id} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="break-all">{invitation.email} / {formatStatus(invitation.role)}</span>
        {(owner || invitation.role === 'MEMBER') && <button className={fieldClass} disabled={change.isPending} onClick={() =>
          change.mutate(() => api.delete(base + '/invitations/' + invitation.id))
        }>Revoke</button>}
      </div>)}
    </div>}
  </div>
}

export default function Teams() {
  const client = useQueryClient()
  const { workspace, setSelected } = useWorkspace()
  const create = useMutation({
    mutationFn: async (name: string) => (await api.post<Workspace>('/api/workspaces', { name })).data,
    onSuccess: (next) => {
      client.setQueryData<Workspace[]>(['workspaces'], previous => [...(previous ?? []), next])
      setSelected(next.id)
      void client.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
  const accept = useMutation({
    mutationFn: async (code: string) => (await api.post<{ workspaceId: string }>('/api/invitations/accept', { code })).data,
    onSuccess: ({ workspaceId }) => {
      setSelected(workspaceId)
      void client.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })

  return <div className="space-y-4">
    <div className="flex flex-wrap gap-3">
      <form onSubmit={event => {
        event.preventDefault()
        const form = event.currentTarget
        const name = String(new FormData(form).get('name')).trim()
        if (name) create.mutate(name, { onSuccess: () => form.reset() })
      }} className={cardClass + ' flex flex-wrap items-end gap-3'}>
        <label className="grid gap-1 text-sm">Workspace name<input name="name" className={fieldClass} maxLength={100} required /></label>
        <button className={primaryClass} disabled={create.isPending}>Create workspace</button>
      </form>
      <form onSubmit={event => {
        event.preventDefault()
        const form = event.currentTarget
        const code = String(new FormData(form).get('code')).trim()
        if (code) accept.mutate(code, { onSuccess: () => form.reset() })
      }} className={cardClass + ' flex flex-wrap items-end gap-3'}>
        <label className="grid gap-1 text-sm">Invitation code<input name="code" className={fieldClass} maxLength={100} required /></label>
        <button className={primaryClass} disabled={accept.isPending}>Join workspace</button>
      </form>
    </div>
    {create.isError && <PageMessage error>Unable to create the workspace.</PageMessage>}
    {accept.isError && <PageMessage error>The invitation is invalid or expired. Sign in with the invited email and check the code.</PageMessage>}
    <details className={cardClass}><summary className="cursor-pointer text-sm font-semibold">Explore a private demo</summary><div className="mt-3"><DemoWorkspaceButton /></div></details>
    <WorkspacePage title="Teams" empty="Create a workspace or enter an invitation code above.">{workspace && <Team key={workspace.id} workspace={workspace} />}</WorkspacePage>
  </div>
}
