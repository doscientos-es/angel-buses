export type Role = 'admin' | 'office' | 'traffic' | 'driver'
export type WorkspacePath = '/' | '/trafico' | '/facturacion' | '/conductor' | '/gastos'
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
  {
    id: 'driver-marta',
    name: 'Marta Vidal',
    role: 'driver',
    home: '/conductor',
    detail: 'Sus servicios publicados',
    driverId: 'conductor-01',
  },
  {
    id: 'driver-luis',
    name: 'Luis Romero',
    role: 'driver',
    home: '/conductor',
    detail: 'Sus servicios publicados',
    driverId: 'conductor-02',
  },
]
export function canOpen(account: DemoAccount, path: string) {
  if (account.role === 'admin' || account.home === path) return true
  if (account.role === 'office' && path === '/facturacion') return true
  return account.role === 'driver' && path === '/gastos'
}
export function canChange(account: DemoAccount | null | undefined, action: string) {
  if (account?.role === 'admin') return true
  if (account?.role === 'office')
    return ['quote', 'send', 'accept', 'deny', 'payment', 'intake', 'invoice'].includes(action)
  if (account?.role === 'traffic') return ['assign', 'publish'].includes(action)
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
