import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

import { canChange, useDemoAuth } from '@/features/access'

import { fallbackTrip, type Channel, type Workspace } from '../domain/operations'
import { localWorkspace } from '../infrastructure/local-workspace'
import { fixture } from '../infrastructure/sample-data'
import { applyServiceAction, type ServiceAction } from './service-actions'

type API = {
  workspace: Workspace
  persistent: boolean
  change: (reference: string, action: ServiceAction) => void
  add: (customer: string, channel: Channel, message: string) => string
  reset: () => void
}
const WorkspaceContext = createContext<API | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { account } = useDemoAuth()
  const [workspace, setWorkspace] = useState<Workspace>(fixture)
  const [persistent, setPersistent] = useState(true)
  useEffect(() => {
    try {
      setWorkspace(localWorkspace.read())
    } catch {
      setPersistent(false)
    }
  }, [])
  const commit = useCallback((next: Workspace) => {
    setWorkspace(next)
    try {
      localWorkspace.save(next)
      setPersistent(true)
    } catch {
      setPersistent(false)
    }
  }, [])
  function change(reference: string, action: ServiceAction) {
    if (!canChange(account, action.kind))
      throw new Error('Tu cuenta no tiene acceso a esta acción.')
    const old = workspace.services.find((row) => row.reference === reference)
    if (!old) throw new Error('No se encontró el servicio.')
    const next = applyServiceAction(old, action, workspace.services)
    commit({ ...workspace, services: workspace.services.map((row) => (row === old ? next : row)) })
  }
  function add(customer: string, channel: Channel, message: string) {
    if (!canChange(account, 'intake')) throw new Error('Tu cuenta no puede añadir solicitudes.')
    const name = customer.trim(),
      body = message.trim()
    if (!name || !body) throw new Error('Indica el cliente y la solicitud.')
    const max = Math.max(
      261,
      ...workspace.services.map((row) => Number(row.reference.slice(3)) || 0),
    )
    const reference = 'TB-' + String(max + 1).padStart(4, '0')
    commit({
      ...workspace,
      services: [
        {
          reference,
          customer: name,
          channel,
          message: body,
          received: 'Ahora',
          trip: { ...fallbackTrip },
          stage: 'new',
          payments: 0,
          invoices: [],
          events: [{ title: 'Solicitud añadida a la bandeja', date: 'Ahora' }],
        },
        ...workspace.services,
      ],
    })
    return reference
  }
  return (
    <WorkspaceContext.Provider
      value={{
        workspace,
        persistent,
        change,
        add,
        reset: () => {
          if (account?.role === 'admin') commit(fixture)
        },
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}
export function useWorkspace() {
  const api = useContext(WorkspaceContext)
  if (!api) throw new Error('No hay espacio de trabajo.')
  return api
}
