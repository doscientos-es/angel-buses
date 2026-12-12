export type Role = 'admin' | 'office' | 'traffic' | 'driver'
export type WorkspacePath =
  | '/'
  | '/trafico'
  | '/facturacion'
  | '/conductor'
  | '/gastos'
  | '/recursos'
export type DemoAccount = {
  id: string
  name: string
  role: Role
  home: WorkspacePath
  detail: string
  driverId?: string
}
export const roles: Record<Role, string> = {
  admin: 'Administración',
  office: 'Oficina',
  traffic: 'Tráfico',
  driver: 'Conducción',
}
export const accounts: DemoAccount[] = [
  {
    id: 'admin',
    name: 'Alicia Moreno',
    role: 'admin',
    home: '/',
    detail: 'Acceso a todas las áreas',
  },
  {
    id: 'office',
    name: 'Clara Vega',
    role: 'office',
    home: '/',
    detail: 'Solicitudes, presupuestos y reservas',
  },
  {
    id: 'traffic',
    name: 'David Soler',
    role: 'traffic',
    home: '/trafico',
    detail: 'Planificación de vehículos y conductores',
  },
]
/** Cada conductor dado de alta en Recursos tiene su propia cuenta de conductor. */
export const driverAccountId = (driverId: string) => 'driver-' + driverId
export const driverIdOfAccount = (id: string) => (id.startsWith('driver-') ? id.slice(7) : null)
export function driverAccount(driver: { id: string; name: string }): DemoAccount {
  return {
    id: driverAccountId(driver.id),
    name: driver.name,
    role: 'driver',
    home: '/conductor',
    detail: 'Sus servicios publicados y sus gastos',
    driverId: driver.id,
  }
}
export function canOpen(account: DemoAccount, path: string) {
  if (account.role === 'admin' || account.home === path) return true
  // El detalle de cada solicitud cuelga de la bandeja de Oficina.
  if (account.role === 'office' && /^\/solicitudes\/[^/]+$/u.test(path)) return true
  if (
    account.role === 'office' &&
    (path === '/facturacion' || /^\/facturacion\/[^/]+$/u.test(path))
  )
    return true
  if (account.role === 'traffic' && path === '/recursos') return true
  return account.role === 'driver' && path === '/gastos'
}
export function canChange(account: DemoAccount | null | undefined, action: string) {
  if (account?.role === 'admin') return true
  if (account?.role === 'office')
    return [
      'quote',
      'send',
      'accept',
      'deny',
      'payment',
      'intake',
      'invoice',
      'edit',
      'remove',
    ].includes(action)
  if (account?.role === 'traffic')
    return ['assign', 'publish', 'unassign', 'resources'].includes(action)
  if (account?.role === 'driver') return action === 'expense-create'
  return false
}
export function initials(name: string) {
  return name
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
}
