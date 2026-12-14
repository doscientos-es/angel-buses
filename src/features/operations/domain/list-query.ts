import { isBooked, stageLabels, type Channel, type Service, type Workspace } from './operations'
import {
  calendarDates,
  calendarToday,
  isMonthOnly,
  parseCalendarFecha,
  trafficViews,
  type TrafficView,
} from './traffic-calendar'

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
export const requestOrders = [
  { id: 'cliente', label: 'Cliente' },
  { id: 'trayecto', label: 'Trayecto' },
  { id: 'fecha', label: 'Fecha del viaje' },
  { id: 'estado', label: 'Estado' },
  { id: 'importe', label: 'Importe' },
] as const
export const trafficOrders = [
  { id: 'salida', label: 'Salida' },
  { id: 'cliente', label: 'Cliente' },
  { id: 'viajeros', label: 'Viajeros' },
  { id: 'estado', label: 'Estado' },
] as const
export const resourceOrders = [
  { id: 'nombre', label: 'Nombre' },
  { id: 'asignaciones', label: 'Servicios' },
] as const

const channels = ['Correo', 'WhatsApp', 'Web', 'Teléfono'] as const
type SortKey<Options extends readonly { id: string }[]> = Options[number]['id']
export type ListState<K extends string> = { orden?: K; dir?: 'asc' | 'desc'; pagina?: number }
export type InboxSearch = ListState<SortKey<typeof requestOrders>> & {
  ref?: string
  q?: string
  estado?: 'new' | 'quotes' | 'booked' | 'denied'
  canal?: Channel
}
export type TrafficSearch = ListState<SortKey<typeof trafficOrders>> & {
  ref?: string
  fecha?: string
  vista?: TrafficView
  conductor?: string
  q?: string
  estado?: 'all' | 'pending' | 'assigned' | 'published'
}
export type ResourceKind = 'drivers' | 'vehicles'
export type ResourcesSearch = ListState<SortKey<typeof resourceOrders>> & {
  tab?: ResourceKind
  q?: string
}
export type ClientsSearch = { q?: string; pagina?: number }

function enumValue<const T extends string>(input: unknown, values: readonly T[]): T | undefined {
  return values.find((value) => value === input)
}
function safeText(input: unknown, limit: number): string | undefined {
  return typeof input === 'string' ? input.slice(0, limit) : undefined
}
function parseList<K extends string>(
  input: Record<string, unknown>,
  orders: ReadonlyArray<{ id: K }>,
): ListState<K> {
  const page =
    typeof input.pagina === 'string' && /^\d+$/u.test(input.pagina)
      ? Number(input.pagina)
      : input.pagina
  return {
    orden: orders.find(({ id }) => id === input.orden)?.id,
    dir: enumValue(input.dir, ['asc', 'desc']),
    pagina: typeof page === 'number' && Number.isSafeInteger(page) && page > 1 ? page : undefined,
  }
}
export function parseInboxSearch(input: Record<string, unknown>): InboxSearch {
  return {
    ...parseList(input, requestOrders),
    ref: safeText(input.ref, 32),
    q: safeText(input.q, 160),
    estado: enumValue(input.estado, ['new', 'quotes', 'booked', 'denied']),
    canal: enumValue(input.canal, channels),
  }
}
export function parseTrafficSearch(input: Record<string, unknown>): TrafficSearch {
  return {
    ...parseList(input, trafficOrders),
    ref: safeText(input.ref, 32),
    fecha: parseCalendarFecha(input.fecha),
    vista: trafficViews.find((item) => item.id === input.vista)?.id,
    conductor: safeText(input.conductor, 80),
    q: safeText(input.q, 160),
    estado: enumValue(input.estado, ['pending', 'assigned', 'published']) ?? 'all',
  }
}
export function parseResourcesSearch(input: Record<string, unknown>): ResourcesSearch {
  return {
    ...parseList(input, resourceOrders),
    tab: enumValue(input.tab, ['drivers', 'vehicles']),
    q: safeText(input.q, 160),
  }
}
export function parseClientsSearch(input: Record<string, unknown>): ClientsSearch {
  return { q: safeText(input.q, 160), pagina: parseList(input, []).pagina }
}
function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es')
}
function matchesText(query: string | undefined, fields: string[]) {
  const words = normalize(query?.trim() ?? '')
    .split(/\s+/u)
    .filter(Boolean)
  const searchable = normalize(fields.join(' '))
  return words.every((word) => searchable.includes(word))
}
function compare(a: string | number | undefined, b: string | number | undefined, desc: boolean) {
  if (a == null || a === '') return b == null || b === '' ? 0 : 1
  if (b == null || b === '') return -1
  const result =
    typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))
  return desc ? -result : result
}
function paginate<T>(rows: T[], target = 1, size = 10) {
  const total = rows.length
  const pages = Math.max(1, Math.ceil(total / size))
  const page = Math.max(1, Math.min(target, pages))
  const offset = (page - 1) * size
  return {
    rows: rows.slice(offset, offset + size),
    page,
    pages,
    total,
    first: total ? offset + 1 : 0,
    last: Math.min(offset + size, total),
  }
}
export type ListPage = Omit<ReturnType<typeof paginate<unknown>>, 'rows'>

/** Los clientes de la demo proceden de solicitudes, no de un directorio independiente. */
export function queryClients(services: Service[], search: ClientsSearch) {
  const clients = new Map<string, { name: string; requests: number; bookings: number }>()
  for (const service of services) {
    const name = service.customer.trim().replace(/\s+/gu, ' ')
    if (!name) continue
    const key = normalize(name)
    const client = clients.get(key) ?? { name, requests: 0, bookings: 0 }
    client.requests += 1
    if (isBooked(service)) client.bookings += 1
    clients.set(key, client)
  }
  const rows = [...clients.values()]
    .filter((client) => matchesText(search.q, [client.name]))
    .sort((a, b) => collator.compare(a.name, b.name))
  return paginate(rows, search.pagina)
}

export function queryRequests(services: Service[], search: InboxSearch) {
  const rows = services.filter((row) => {
    if (search.canal && row.channel !== search.canal) return false
    if (
      !matchesText(search.q, [
        row.customer,
        row.reference,
        row.trip.origin,
        row.trip.destination,
        row.message,
      ])
    )
      return false
    if (search.estado === 'new') return row.stage === 'new'
    if (search.estado === 'quotes') return row.stage === 'draft' || row.stage === 'quoted'
    if (search.estado === 'booked') return isBooked(row)
    if (search.estado === 'denied') return row.stage === 'denied'
    return true
  })
  const values = {
    cliente: (row: Service) => row.customer,
    trayecto: (row: Service) => row.trip.origin && row.trip.origin + ' ' + row.trip.destination,
    fecha: (row: Service) => row.trip.date,
    estado: (row: Service) => stageLabels[row.stage],
    importe: (row: Service) => row.quoteCents,
  }
  const by = search.orden ? values[search.orden] : (row: Service) => row.received
  rows.sort(
    (a, b) =>
      compare(by(a), by(b), search.orden ? search.dir === 'desc' : true) ||
      compare(a.reference, b.reference, true),
  )
  return paginate(rows, search.pagina)
}
export function queryTraffic(workspace: Workspace, search: TrafficSearch) {
  const booked = workspace.services.filter(isBooked)
  const dates = [...new Set(booked.map((s) => s.trip.date))].sort()
  const focus = booked.find((row) => row.reference === search.ref)
  /** Con `fecha=YYYY-MM` se ve el mes sin ningún día elegido. */
  const picked = !isMonthOnly(search.fecha)
  const selection =
    (picked ? search.fecha : search.fecha + '-01') ??
    focus?.trip.date ??
    dates[0] ??
    calendarToday()
  const view = search.vista ?? 'agenda'
  const period = new Set(calendarDates(selection, view))
  const drivers = new Map(workspace.resources.drivers.map((row) => [row.id, row.name]))
  const vehicles = new Map(
    workspace.resources.vehicles.map((row) => [row.id, row.name + ' ' + row.plate]),
  )
  const rows = booked.filter((row) => {
    if (!period.has(row.trip.date)) return false
    if (search.conductor === 'none' && row.driverId) return false
    if (search.conductor && search.conductor !== 'none' && row.driverId !== search.conductor)
      return false
    const stage = search.estado === 'pending' ? 'booked' : search.estado
    if (stage && stage !== 'all' && row.stage !== stage) return false
    return matchesText(search.q, [
      row.customer,
      row.reference,
      row.trip.origin,
      row.trip.destination,
      drivers.get(row.driverId ?? '') ?? '',
      vehicles.get(row.vehicleId ?? '') ?? '',
    ])
  })
  const values = {
    salida: (row: Service) => row.trip.departure,
    cliente: (row: Service) => row.customer,
    estado: (row: Service) => stageLabels[row.stage],
    viajeros: (row: Service) => row.trip.passengers,
  }
  const by = values[search.orden ?? 'salida']
  const chronological = (a: Service, b: Service) =>
    compare(a.trip.date + a.trip.departure, b.trip.date + b.trip.departure, false) ||
    compare(a.reference, b.reference, false)
  const periodRows = [...rows].sort(chronological)
  rows.sort((a, b) => compare(by(a), by(b), search.dir === 'desc') || chronological(a, b))
  return {
    ...paginate(rows, search.pagina),
    periodRows,
    booked,
    dates,
    selection,
    picked,
    focus,
    view,
  }
}
export function queryResources(workspace: Workspace, kind: ResourceKind, search: ResourcesSearch) {
  const counts = new Map<string, number>()
  for (const service of workspace.services) {
    if (service.stage !== 'assigned' && service.stage !== 'published') continue
    const id = kind === 'drivers' ? service.driverId : service.vehicleId
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const rows = workspace.resources[kind].filter((row) =>
    matchesText(search.q, [row.name, 'plate' in row ? row.plate : '']),
  )
  const by =
    search.orden === 'asignaciones'
      ? (row: (typeof rows)[number]) => counts.get(row.id) ?? 0
      : (row: (typeof rows)[number]) => row.name
  rows.sort((a, b) => compare(by(a), by(b), search.dir === 'desc') || compare(a.id, b.id, false))
  return { ...paginate(rows, search.pagina), counts }
}
