import {
  assertTrip,
  assignmentIssue,
  estimate,
  invoiceOptions,
  isBooked,
  suggestedDeposit,
  type InvoiceKind,
  type Service,
  type Trip,
} from '../domain/operations'

export type ServiceAction =
  | { kind: 'quote'; trip: Trip; cents: number }
  | { kind: 'send' | 'accept' | 'publish' }
  | { kind: 'payment'; cents: number }
  | { kind: 'assign'; vehicleId: string; driverId: string }
  | { kind: 'invoice'; invoiceKind: InvoiceKind }

const moment = () =>
  new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' }).format(new Date())
const update = (s: Service, patch: Partial<Service>, title: string): Service => ({
  ...s,
  ...patch,
  events: [{ title, date: moment() }, ...s.events],
})

export function applyServiceAction(s: Service, action: ServiceAction, all: Service[]): Service {
  switch (action.kind) {
    case 'quote': {
      if (s.stage === 'published' || s.invoices.length)
        throw new Error('Este servicio ya se ha publicado o facturado.')
      assertTrip(action.trip)
      if (!Number.isSafeInteger(action.cents) || action.cents < 1)
        throw new Error('Introduce un precio válido.')
      if (Math.max(s.payments, s.advanceCents ?? 0) > action.cents)
        throw new Error('El nuevo total no puede ser inferior a los pagos registrados.')
      if (isBooked(s))
        return update(
          s,
          {
            trip: action.trip,
            quoteCents: action.cents,
            stage: 'booked',
            advanceCents: s.advanceCents ?? suggestedDeposit(s.quoteCents ?? 0),
            vehicleId: undefined,
            driverId: undefined,
          },
          'Servicio revisado; pendiente de reasignación',
        )
      return update(
        s,
        { trip: action.trip, quoteCents: action.cents, stage: 'draft', followUp: undefined },
        'Presupuesto revisado y guardado',
      )
    }
    case 'send':
      if (s.stage !== 'draft') throw new Error('Guarda primero el presupuesto.')
      return update(
        s,
        { stage: 'quoted', followUp: 'En 3 días' },
        'Envío registrado; seguimiento programado',
      )
    case 'accept':
      if (s.stage !== 'quoted') throw new Error('Primero simula el envío del presupuesto.')
      return update(
        s,
        {
          stage: 'booked',
          advanceCents: s.advanceCents ?? suggestedDeposit(s.quoteCents ?? 0),
          followUp: undefined,
        },
        'Reserva confirmada; seguimiento cancelado',
      )
    case 'payment':
      if (
        !isBooked(s) ||
        !Number.isSafeInteger(action.cents) ||
        action.cents <= 0 ||
        action.cents > (s.quoteCents ?? 0) - s.payments
      )
        throw new Error('El pago debe estar entre cero y el saldo pendiente.')
      return update(s, { payments: s.payments + action.cents }, 'Pago externo registrado')
    case 'assign': {
      if (!isBooked(s) || s.stage === 'published')
        throw new Error('Este servicio no admite cambios de asignación.')
      const error = assignmentIssue(s, all, action.vehicleId, action.driverId)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'assigned', vehicleId: action.vehicleId, driverId: action.driverId },
        'Tráfico guardó vehículo y conductor',
      )
    }
    case 'publish': {
      if (s.stage !== 'assigned' || !s.vehicleId || !s.driverId)
        throw new Error('Asigna un vehículo y un conductor antes de publicar.')
      const error = assignmentIssue(s, all, s.vehicleId, s.driverId)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'published' },
        'Tráfico publicó el servicio en el portal de conductor',
      )
    }
    case 'invoice': {
      if (s.stage !== 'published') throw new Error('Publica primero el servicio desde Tráfico.')
      const next = invoiceOptions(s).find((row) => row.kind === action.invoiceKind)
      if (!next || next.cents <= 0) throw new Error('Este documento ya no se puede generar.')
      const id = s.reference + '-F' + (s.invoices.length + 1)
      return update(
        s,
        { invoices: [...s.invoices, { id, kind: next.kind, cents: next.cents }] },
        'Documento de facturación preparado',
      )
    }
  }
}

export function defaultQuote(trip: Trip) {
  return trip.kilometers > 0 && trip.passengers > 0 ? estimate(trip) : 0
}
