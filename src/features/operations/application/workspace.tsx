import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { canChange, useDemoAuth } from '@/features/access'

import { fallbackTrip, formatMoment, type Channel, type Workspace } from '../domain/operations'
import { localWorkspace } from '../infrastructure/local-workspace'
import { createFixture, fixture } from '../infrastructure/sample-data'
import { demoNow, runAutomations } from './confirmation-automation'
import { applyResourceAction, type ResourceAction } from './resource-actions'
import { applyServiceAction, type ServiceAction } from './service-actions'

const TICK_MS = 15_000
type API = {
  workspace: Workspace
  /** Hora de la demo (incluye el desplazamiento simulado). Se refresca cada pocos segundos. */
  now: number
  persistent: boolean
  change: (reference: string, action: ServiceAction) => void
  add: (customer: string, channel: Channel, message: string) => string
  remove: (reference: string) => void
  manageResources: (action: ResourceAction) => void
  /** Herramienta de demo: adelanta el reloj de la demo; `0` vuelve a la hora real. */
  advanceClock: (ms: number) => void
  reset: () => void
}
const WorkspaceContext = createContext<API | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { account } = useDemoAuth()
  const [workspace, setWorkspace] = useState<Workspace>(fixture)
  const [now, setNow] = useState(() => Date.now())
  const [persistent, setPersistent] = useState(true)
  const current = useRef(workspace)
  const commit = useCallback((next: Workspace) => {
    current.current = next
    setWorkspace(next)
    setNow(demoNow(next))
    try {
      localWorkspace.save(next)
      setPersistent(true)
    } catch {
      setPersistent(false)
    }
  }, [])
  /** Aplica avisos y denegaciones vencidos. Idempotente: sin cambios no guarda nada. */
  const tick = useCallback(() => {
    const next = runAutomations(current.current, demoNow(current.current))
    if (next !== current.current) commit(next)
    else setNow(demoNow(current.current))
  }, [commit])
  useEffect(() => {
    let loaded = fixture
    try {
      loaded = localWorkspace.read()
    } catch {
      setPersistent(false)
    }
    current.current = loaded
    setWorkspace(loaded)
    tick()
    const timer = window.setInterval(tick, TICK_MS)
    const wake = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [tick])
  function change(reference: string, action: ServiceAction) {
    if (!canChange(account, action.kind))
      throw new Error('Tu cuenta no tiene acceso a esta acción.')
    const ws = current.current
    const old = ws.services.find((row) => row.reference === reference)
    if (!old) throw new Error('No se encontró el servicio.')
    const next = applyServiceAction(old, action, ws.services, demoNow(ws), ws.resources)
    if (next !== old)
      commit({ ...ws, services: ws.services.map((row) => (row === old ? next : row)) })
  }
  function remove(reference: string) {
    if (!canChange(account, 'remove')) throw new Error('Tu cuenta no puede eliminar solicitudes.')
    const ws = current.current
    const old = ws.services.find((row) => row.reference === reference)
    if (!old) throw new Error('No se encontró el servicio.')
    if (['assigned', 'published'].includes(old.stage))
      throw new Error('Libera la asignación en Tráfico antes de eliminarlo.')
    if (old.invoices.length || old.payments > 0)
      throw new Error('Tiene facturas o pagos registrados y no se puede eliminar.')
    commit({ ...ws, services: ws.services.filter((row) => row !== old) })
  }
  function manageResources(action: ResourceAction) {
    if (!canChange(account, 'resources'))
      throw new Error('Tu cuenta no puede gestionar conductores ni vehículos.')
    commit(applyResourceAction(current.current, action))
  }
  function advanceClock(ms: number) {
    if (!canChange(account, 'clock')) throw new Error('Tu cuenta no puede mover el reloj.')
    const ws = current.current
    const moved = { ...ws, clockOffsetMs: ms === 0 ? 0 : ws.clockOffsetMs + ms }
    commit(runAutomations(moved, demoNow(moved)))
  }
  function add(customer: string, channel: Channel, message: string) {
    if (!canChange(account, 'intake')) throw new Error('Tu cuenta no puede añadir solicitudes.')
    const name = customer.trim(),
      body = message.trim()
    if (!name || !body) throw new Error('Indica el cliente y la solicitud.')
    const workspace = current.current
    const max = Math.max(
      261,
      ...workspace.services.map((row) => Number(row.reference.slice(3)) || 0),
    )
    const reference = 'TB-' + String(max + 1).padStart(4, '0')
    const stamp = formatMoment(demoNow(workspace))
    commit({
      ...workspace,
      services: [
        {
          reference,
          customer: name,
          channel,
          message: body,
          received: stamp,
          trip: { ...fallbackTrip },
          stage: 'new',
          payments: 0,
          invoices: [],
          events: [{ title: 'Solicitud añadida a la bandeja', date: stamp }],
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
        now,
        persistent,
        change,
        add,
        remove,
        manageResources,
        advanceClock,
        reset: () => {
          if (account?.role === 'admin') commit(createFixture())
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
