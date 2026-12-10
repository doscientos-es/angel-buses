import { useState } from 'react'

import { type ServiceAction } from './service-actions'
import { useWorkspace } from './workspace'
export { defaultQuote } from './service-actions'
export { localAssistant } from '../infrastructure/demo-adapters'

/** Conductores y vehículos vigentes (editables en Recursos). */
export function useResources() {
  return useWorkspace().workspace.resources
}

export function useServiceAction(reference: string) {
  const { change } = useWorkspace()
  const [error, setError] = useState('')
  return {
    error,
    run: (action: ServiceAction) => {
      try {
        change(reference, action)
        setError('')
        return true
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'No se pudo guardar.')
        return false
      }
    },
  }
}
