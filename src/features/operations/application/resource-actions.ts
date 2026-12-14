import {
  licenceTypes,
  type Driver,
  type DriverProfile,
  type Vehicle,
  type Workspace,
} from '../domain/operations'

export type ResourceAction =
  | { kind: 'saveDriver'; id?: string; name: string; profile?: DriverProfile }
  | { kind: 'removeDriver'; id: string }
  | { kind: 'saveVehicle'; id?: string; name: string; seats: number; plate: string }
  | { kind: 'removeVehicle'; id: string }

const initialsOf = (name: string) =>
  name
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()

function nextId(prefix: string, ids: string[]) {
  const max = Math.max(0, ...ids.map((id) => Number(id.slice(prefix.length + 1)) || 0))
  return prefix + '-' + String(max + 1).padStart(2, '0')
}
function assertName(name: string, others: { id: string; name: string }[], id?: string) {
  if (name.length < 2 || name.length > 60)
    throw new Error('El nombre debe tener entre 2 y 60 caracteres.')
  if (others.some((o) => o.id !== id && o.name.toLowerCase() === name.toLowerCase()))
    throw new Error('Ya existe un recurso con ese nombre.')
}
const isoDate = /^\d{4}-\d{2}-\d{2}$/u
/** Limpia y valida la ficha del conductor; los campos vacíos no se guardan. */
function cleanProfile(input: DriverProfile = {}): DriverProfile {
  const email = input.email?.trim().toLowerCase() || undefined
  const phone = input.phone?.trim().replace(/\s+/gu, ' ') || undefined
  const document = input.document?.trim().toUpperCase().replace(/[\s-]/gu, '') || undefined
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email))
    throw new Error('El correo electrónico no es válido.')
  if (phone && (phone.replace(/\D/gu, '').length < 9 || !/^\+?[\d\s]+$/u.test(phone)))
    throw new Error('El teléfono debe tener al menos 9 dígitos.')
  if (document && !/^([XYZ]\d{7}|\d{8})[A-Z]$/u.test(document))
    throw new Error('El DNI o NIE no es válido (p. ej. 12345678Z).')
  if (input.licence && !licenceTypes.includes(input.licence))
    throw new Error('Elige un tipo de carnet válido.')
  for (const date of [input.licenceExpiry, input.hiredOn])
    if (date && !isoDate.test(date)) throw new Error('Revisa las fechas.')
  const profile: DriverProfile = {
    email,
    phone,
    document,
    licence: input.licence,
    licenceExpiry: input.licenceExpiry || undefined,
    hiredOn: input.hiredOn || undefined,
  }
  return Object.fromEntries(
    Object.entries(profile).filter(([, value]) => value !== undefined),
  ) as DriverProfile
}
const inUse = (ws: Workspace, key: 'vehicleId' | 'driverId', id: string) =>
  ws.services.filter((s) => ['assigned', 'published'].includes(s.stage) && s[key] === id)

/** Altas, ediciones y bajas de conductores y vehículos, con las reglas que protegen los servicios. */
export function applyResourceAction(ws: Workspace, action: ResourceAction): Workspace {
  const { vehicles, drivers } = ws.resources
  switch (action.kind) {
    case 'saveDriver': {
      const name = action.name.trim().replace(/\s+/gu, ' ')
      assertName(name, drivers, action.id)
      const driver: Driver = {
        id:
          action.id ??
          nextId(
            'conductor',
            drivers.map((d) => d.id),
          ),
        name,
        initials: initialsOf(name),
        ...cleanProfile(action.profile),
      }
      const list = action.id
        ? drivers.map((d) => (d.id === action.id ? driver : d))
        : [...drivers, driver]
      return { ...ws, resources: { vehicles, drivers: list } }
    }
    case 'removeDriver': {
      const used = inUse(ws, 'driverId', action.id)
      if (used.length)
        throw new Error(
          'Está asignado a ' +
            used.map((s) => s.reference).join(', ') +
            '. Libera esos servicios antes.',
        )
      return { ...ws, resources: { vehicles, drivers: drivers.filter((d) => d.id !== action.id) } }
    }
    case 'saveVehicle': {
      const name = action.name.trim().replace(/\s+/gu, ' ')
      assertName(name, vehicles, action.id)
      if (!Number.isInteger(action.seats) || action.seats < 1 || action.seats > 90)
        throw new Error('Las plazas deben estar entre 1 y 90.')
      const tooSmall = action.id
        ? inUse(ws, 'vehicleId', action.id).find((s) => s.trip.passengers > action.seats)
        : undefined
      if (tooSmall)
        throw new Error('Con ' + action.seats + ' plazas no cabe ' + tooSmall.reference + '.')
      const vehicle: Vehicle = {
        id:
          action.id ??
          nextId(
            'flota',
            vehicles.map((v) => v.id),
          ),
        name,
        seats: action.seats,
        plate: action.plate.trim() || 'Sin matrícula',
      }
      const list = action.id
        ? vehicles.map((v) => (v.id === action.id ? vehicle : v))
        : [...vehicles, vehicle]
      return { ...ws, resources: { vehicles: list, drivers } }
    }
    case 'removeVehicle': {
      const used = inUse(ws, 'vehicleId', action.id)
      if (used.length)
        throw new Error(
          'Está asignado a ' +
            used.map((s) => s.reference).join(', ') +
            '. Libera esos servicios antes.',
        )
      return { ...ws, resources: { vehicles: vehicles.filter((v) => v.id !== action.id), drivers } }
    }
  }
}
