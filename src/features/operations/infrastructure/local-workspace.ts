import { defaultResources, type Resources, type Workspace } from '../domain/operations'
import { createFixture } from './sample-data'

export interface DemoWorkspaceRepository {
  read(): Workspace
  save(next: Workspace): void
}
const key = 'torres-bus-demo:v2'
/** Los datos guardados antes de existir el módulo de recursos usan la flota de ejemplo. */
function readResources(val: object): Resources {
  const found = 'resources' in val ? (val.resources as Partial<Resources> | null) : null
  return Array.isArray(found?.vehicles) && Array.isArray(found.drivers)
    ? { vehicles: found.vehicles, drivers: found.drivers }
    : structuredClone(defaultResources)
}

/** Busca un conductor en lo guardado; la sesión se restaura antes de cargar el espacio. */
export function findStoredDriver(driverId: string) {
  try {
    return localWorkspace.read().resources.drivers.find((d) => d.id === driverId)
  } catch {
    return defaultResources.drivers.find((d) => d.id === driverId)
  }
}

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
        return { ...(val as Workspace), resources: readResources(val) }
    }
    const initial = createFixture()
    localStorage.setItem(key, JSON.stringify(initial))
    return initial
  },
  save(next) {
    localStorage.setItem(key, JSON.stringify(next))
  },
}
