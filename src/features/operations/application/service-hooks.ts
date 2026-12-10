import { useRef, useState } from 'react'

import { simulateLatency } from '../infrastructure/latency'
import { type ServiceAction } from './service-actions'
import { useWorkspace } from './workspace'
export { defaultQuote } from './service-actions'
export { localAssistant } from '../infrastructure/demo-adapters'
export { simulateLatency } from '../infrastructure/latency'

/** Conductores y vehículos vigentes (editables en Recursos). */
export function useResources() {
  return useWorkspace().workspace.resources
}

/**
 * Ejecuta una acción sobre el servicio como lo haría un servidor: tarda un momento, bloquea
 * acciones repetidas mientras `pending` y devuelve `true` solo si se guardó.
 */
export function useServiceAction(reference: string) {
  const { change } = useWorkspace()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const inFlight = useRef(false)
  return {
    error,
    pending,
    run: async (action: ServiceAction) => {
      if (inFlight.current) return false
      inFlight.current = true
      setPending(true)
      setError('')
      try {
        await simulateLatency('server')
        change(reference, action)
        return true
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'No se pudo guardar.')
        return false
      } finally {
        inFlight.current = false
        setPending(false)
      }
    },
  }
}
