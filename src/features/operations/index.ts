export { WorkspaceProvider, useWorkspace } from './application/workspace'
export { InboxPage } from './ui/inbox-page'
export {
  parseInboxSearch,
  parseClientsSearch,
  parseResourcesSearch,
  parseTrafficSearch,
  type InboxSearch,
} from './domain/list-query'
export { TrafficPage } from './ui/traffic-page'
export { ClientsPage } from './ui/clients-page'
export { BillingPage } from './ui/billing-page'
export { DriverPage } from './ui/driver-page'
export { parseDriverFilter, type DriverFilter } from './domain/driver-agenda'
export { EmptyBlock, WorkspacePage } from './ui/operation-primitives'
export { ResourcesPage } from './ui/resources-page'
export { findStoredDriver } from './infrastructure/local-workspace'
export { money, shortDate, type Service } from './domain/operations'
export { simulateLatency, useResources } from './application/service-hooks'
export { validateBillingSearch } from './domain/billing-list'
