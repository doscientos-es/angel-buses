import type { Workspace } from '../domain/operations'
import { createFixture } from './sample-data'

export interface DemoWorkspaceRepository {
  read(): Workspace
  save(next: Workspace): void
}
const key = 'torres-bus-demo:v2'

export const localWorkspace: DemoWorkspaceRepository = {
  /** La primera lectura guarda las muestras, para que recargar no reinicie sus plazos. */
  read() {
    const raw = localStorage.getItem(key)
    if (raw) {
      const val: unknown = JSON.parse(raw)
      if (
        typeof val === 'object' &&
        val !== null &&
        'version' in val &&
        val.version === 2 &&
        'services' in val &&
        Array.isArray(val.services) &&
        'clockOffsetMs' in val &&
        typeof val.clockOffsetMs === 'number'
      )
        return val as Workspace
    }
    const initial = createFixture()
    localStorage.setItem(key, JSON.stringify(initial))
    return initial
  },
  save(next) {
    localStorage.setItem(key, JSON.stringify(next))
  },
}
