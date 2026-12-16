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
export type DriverField = 'name' | 'email' | 'phone' | 'document' | 'licenceExpiry' | 'hiredOn'
/**
 * Errores del formulario de conductor, uno por campo, para mostrarlos bajo cada input.
 * En el formulario el correo y el teléfono son obligatorios.
 */
export function driverFieldErrors(
  name: string,
  profile: DriverProfile,
  drivers: { id: string; name: string }[],
  id?: string,
): Partial<Record<DriverField, string>> {
  const errors: Partial<Record<DriverField, string>> = {}
  const clean = name.trim().replace(/\s+/gu, ' ')
  if (clean.length < 2) errors.name = 'Escribe el nombre y los apellidos.'
  else if (clean.length > 60) errors.name = 'Máximo 60 caracteres.'
  else if (drivers.some((d) => d.id !== id && d.name.toLowerCase() === clean.toLowerCase()))
    errors.name = 'Ya existe un conductor con ese nombre.'
  const email = profile.email?.trim() ?? ''
  if (!email) errors.email = 'Escribe el correo electrónico.'
  else if (!emailPattern.test(email)) errors.email = 'Correo no válido.'
  const phone = profile.phone?.trim() ?? ''
  if (!phone) errors.phone = 'Escribe el teléfono.'
  else if (!phoneOk(phone)) errors.phone = 'Debe tener al menos 9 dígitos.'
  const document = normalizeDocument(profile.document)
  if (document && !documentPattern.test(document)) errors.document = 'DNI o NIE no válido.'
  if (profile.licenceExpiry && !isoDate.test(profile.licenceExpiry))
    errors.licenceExpiry = 'Fecha no válida.'
  if (profile.hiredOn && !isoDate.test(profile.hiredOn)) errors.hiredOn = 'Fecha no válida.'
  return errors
}
export type VehicleField = 'name' | 'seats' | 'plate'
/** Errores del formulario de vehículo, uno por campo, para mostrarlos bajo cada input. */
export function vehicleFieldErrors(
  name: string,
  seats: string,
  plate: string,
  vehicles: { id: string; name: string }[],
  id?: string,
): Partial<Record<VehicleField, string>> {
  const errors: Partial<Record<VehicleField, string>> = {}
  const clean = name.trim().replace(/\s+/gu, ' ')
  if (clean.length < 2) errors.name = 'Escribe el nombre del vehículo.'
  else if (clean.length > 60) errors.name = 'Máximo 60 caracteres.'
  else if (vehicles.some((v) => v.id !== id && v.name.toLowerCase() === clean.toLowerCase()))
    errors.name = 'Ya existe un vehículo con ese nombre.'
  const count = Number(seats)
  if (!seats.trim()) errors.seats = 'Escribe las plazas.'
  else if (!Number.isInteger(count) || count < 1 || count > 90)
    errors.seats = 'Entre 1 y 90 plazas.'
  if (plate.trim().length > 20) errors.plate = 'Máximo 20 caracteres.'
  return errors
}
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
const documentPattern = /^([XYZ]\d{7}|\d{8})[A-Z]$/u
const phoneOk = (phone: string) =>
  phone.replace(/\D/gu, '').length >= 9 && /^\+?[\d\s]+$/u.test(phone)
const normalizeDocument = (value?: string) =>
  value?.trim().toUpperCase().replace(/[\s-]/gu, '') || undefined
const isoDate = /^\d{4}-\d{2}-\d{2}$/u
/** Limpia y valida la ficha del conductor; los campos vacíos no se guardan. */
function cleanProfile(input: DriverProfile = {}): DriverProfile {
  const email = input.email?.trim().toLowerCase() || undefined
  const phone = input.phone?.trim().replace(/\s+/gu, ' ') || undefined
  const document = normalizeDocument(input.document)
  if (email && !emailPattern.test(email)) throw new Error('El correo electrónico no es válido.')
  if (phone && !phoneOk(phone)) throw new Error('El teléfono debe tener al menos 9 dígitos.')
  if (document && !documentPattern.test(document))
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
