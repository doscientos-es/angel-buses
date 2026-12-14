import type { Confirmation } from './confirmation'

export const stages = [
  'new',
  'draft',
  'quoted',
  'denied',
  'booked',
  'assigned',
  'published',
] as const
export type Stage = (typeof stages)[number]
export type Channel = 'Correo' | 'WhatsApp' | 'Web' | 'Teléfono'
export type Trip = {
  date: string
  departure: string
  arrival: string
  origin: string
  destination: string
  passengers: number
  kilometers: number
}
export type TimelineEvent = { title: string; date: string }
export type InvoiceKind = 'single' | 'deposit' | 'balance'
export type DemoInvoice = { id: string; kind: InvoiceKind; cents: number; issuedAt?: number }
export type Service = {
  reference: string
  customer: string
  channel: Channel
  message: string
  received: string
  trip: Trip
  stage: Stage
  quoteCents?: number
  advanceCents?: number
  confirmation?: Confirmation
  payments: number
  vehicleId?: string
  driverId?: string
  events: TimelineEvent[]
  invoices: DemoInvoice[]
}
export type Vehicle = { id: string; name: string; seats: number; plate: string }
/** Carnets profesionales con los que se puede conducir un autocar o minibús. */
export const licenceTypes = ['D1', 'D', 'D1+E', 'D+E'] as const
export type LicenceType = (typeof licenceTypes)[number]
/** Datos de ficha del conductor como usuario. Opcionales: los conductores de ejemplo no los tienen. */
export type DriverProfile = {
  email?: string
  phone?: string
  /** DNI o NIE. */
  document?: string
  licence?: LicenceType
  /** Caducidad del carnet, `YYYY-MM-DD`. */
  licenceExpiry?: string
  /** Fecha de alta en la empresa, `YYYY-MM-DD`. */
  hiredOn?: string
}
export type Driver = { id: string; name: string; initials: string } & DriverProfile
/** `clockOffsetMs` solo lo mueve la herramienta de demo «Simular paso del tiempo». */
export type Workspace = {
  version: 2
  services: Service[]
  clockOffsetMs: number
  resources: Resources
}
export const stageLabels: Record<Stage, string> = {
  new: 'Por revisar',
  draft: 'Borrador',
  quoted: 'Presupuesto enviado',
  denied: 'Denegado',
  booked: 'Reservado',
  assigned: 'Asignado',
  published: 'Publicado',
}
export const invoiceLabels: Record<InvoiceKind, string> = {
  single: 'Factura única',
  deposit: 'Factura de anticipo',
  balance: 'Factura de saldo',
}
export const vehicleFleet: Vehicle[] = [
  { id: 'flota-01', name: 'Autocar 01', seats: 55, plate: 'Unidad 01' },
  { id: 'flota-02', name: 'Autocar 02', seats: 49, plate: 'Unidad 02' },
  { id: 'flota-03', name: 'Minibús 03', seats: 24, plate: 'Unidad 03' },
  { id: 'flota-04', name: 'Minibús 04', seats: 19, plate: 'Unidad 04' },
]
export const crew: Driver[] = [
  { id: 'conductor-01', name: 'Marta Vidal', initials: 'MV' },
  { id: 'conductor-02', name: 'Luis Romero', initials: 'LR' },
  { id: 'conductor-03', name: 'Nora Serra', initials: 'NS' },
]
const esMoney = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const esDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const esMoment = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' })
export const money = (cents: number) => esMoney.format(cents / 100)
export const formatMoment = (ms: number) => esMoment.format(new Date(ms))
export const shortDate = (date: string) =>
  date ? esDate.format(new Date(date + 'T12:00:00Z')) : 'Sin fecha'
export const fallbackTrip: Trip = {
  date: '',
  departure: '',
  arrival: '',
  origin: '',
  destination: '',
  passengers: 0,
  kilometers: 0,
}
export const estimate = (trip: Trip) =>
  Math.round((95 + trip.kilometers * (trip.passengers > 24 ? 1.65 : 1.26)) * 100)
export const suggestedDeposit = (cents: number) => Math.round(cents * 0.3)
export const isBooked = (service: Service) =>
  ['booked', 'assigned', 'published'].includes(service.stage)

export function assertTrip(trip: Trip) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(trip.date) ||
    !trip.origin.trim() ||
    !trip.destination.trim() ||
    !/^([01]\d|2[0-3]):[0-5]\d$/u.test(trip.departure) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/u.test(trip.arrival) ||
    trip.departure >= trip.arrival ||
    !Number.isInteger(trip.passengers) ||
    trip.passengers < 1 ||
    trip.passengers > 1000 ||
    !Number.isFinite(trip.kilometers) ||
    trip.kilometers < 1 ||
    trip.kilometers > 5000
  )
    throw new Error('Revisa la fecha, la ruta, las horas, los viajeros y los kilómetros.')
}

/** Flota y conductores editables; los valores por defecto son las muestras de la demo. */
export type Resources = { vehicles: Vehicle[]; drivers: Driver[] }
export const defaultResources: Resources = { vehicles: vehicleFleet, drivers: crew }

export function assignmentIssue(
  target: Service,
  services: Service[],
  vehicleId: string,
  driverId: string,
  resources: Resources = defaultResources,
) {
  const vehicle = resources.vehicles.find((item) => item.id === vehicleId)
  if (!vehicle || !resources.drivers.some((item) => item.id === driverId))
    return 'Selecciona un vehículo y un conductor.'
  if (vehicle.seats < target.trip.passengers) return 'El vehículo no tiene plazas suficientes.'
  const clash = services.find(
    (s) =>
      s.reference !== target.reference &&
      ['assigned', 'published'].includes(s.stage) &&
      s.trip.date === target.trip.date &&
      s.trip.departure < target.trip.arrival &&
      s.trip.arrival > target.trip.departure &&
      (s.vehicleId === vehicleId || s.driverId === driverId),
  )
  return clash ? 'Conflicto de horario con ' + clash.reference + '.' : null
}

export function suggestAssignment(
  target: Service,
  rows: Service[],
  resources: Resources = defaultResources,
) {
  for (const bus of [...resources.vehicles].sort((a, b) => a.seats - b.seats)) {
    for (const driver of resources.drivers)
      if (!assignmentIssue(target, rows, bus.id, driver.id, resources))
        return { vehicleId: bus.id, driverId: driver.id }
  }
  return null
}

export function invoiceOptions(service: Service): { kind: InvoiceKind; cents: number }[] {
  const quote = service.quoteCents ?? 0
  const deposit = service.advanceCents ?? suggestedDeposit(quote)
  if (service.invoices.some((i) => i.kind === 'single' || i.kind === 'balance')) return []
  if (service.invoices.some((i) => i.kind === 'deposit'))
    return [{ kind: 'balance', cents: quote - deposit }]
  return [
    { kind: 'single', cents: quote },
    { kind: 'deposit', cents: deposit },
  ]
}
