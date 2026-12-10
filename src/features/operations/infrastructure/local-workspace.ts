import type { Workspace } from '../domain/operations'
import { fixture } from './sample-data'

export interface DemoWorkspaceRepository {
  read(): Workspace
  save(next: Workspace): void
}
const key = 'torres-bus-demo:v1'

export const localWorkspace: DemoWorkspaceRepository = {
  read() {
    const raw = localStorage.getItem(key)
    if (!raw) return fixture
    const val: unknown = JSON.parse(raw)
    if (
      typeof val === 'object' &&
      val !== null &&
      'version' in val &&
      val.version === 1 &&
      'services' in val &&
      Array.isArray(val.services)
    )
      return val as Workspace
    return fixture
  },
  save(next) {
    localStorage.setItem(key, JSON.stringify(next))
  },
}
