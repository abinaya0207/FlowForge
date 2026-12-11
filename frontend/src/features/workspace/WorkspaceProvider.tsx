import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { WorkspaceContext } from './workspaceContext'

export default function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  const [selected, setSelected] = useState('')
  return <QueryClientProvider client={client}>
    <WorkspaceContext.Provider value={{ selected, setSelected }}>{children}</WorkspaceContext.Provider>
  </QueryClientProvider>
}
