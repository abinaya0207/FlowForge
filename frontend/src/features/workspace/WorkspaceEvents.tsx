import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import { useWorkspace } from './workspaceContext'
import { workspacePath } from './projectApi'

export default function WorkspaceEvents() {
  const { workspace } = useWorkspace()
  const client = useQueryClient()
  const token = useAuthStore(state => state.accessToken)
  const id = workspace?.id

  useEffect(() => {
    if (!id || !token) return
    const controller = new AbortController()
    let retry: number | undefined
    let stopped = false

    async function connect(bearer: string, workspaceId: string) {
      try {
        const response = await fetch(api.getUri({ url: workspacePath(workspaceId) + '/events' }), {
          headers: { Authorization: 'Bearer ' + bearer, Accept: 'text/event-stream' },
          signal: controller.signal,
        })
        if (response.status === 401) {
          stopped = true
          useAuthStore.getState().expireSession(bearer)
          return
        }
        if (response.status === 403 || response.status === 404) {
          stopped = true
          void client.invalidateQueries({ queryKey: ['workspaces'] })
        }
        if (!response.ok || !response.body) return
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += value
          const events = buffer.split('\n\n')
          buffer = events.pop() ?? ''
          if (events.some(event => event.includes('event:workspace'))) {
            for (const key of ['activity', 'summary', 'tasks', 'calendar']) {
              void client.invalidateQueries({ queryKey: [key, workspaceId] })
            }
          }
        }
      } catch {
        // Queries remain available during a disconnected event stream.
      } finally {
        if (!stopped && !controller.signal.aborted) retry = window.setTimeout(() => void connect(bearer, workspaceId), 3000)
      }
    }

    void connect(token, id)
    return () => { controller.abort(); window.clearTimeout(retry) }
  }, [client, token, id])

  return null
}
